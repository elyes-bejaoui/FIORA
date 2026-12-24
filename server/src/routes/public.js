import { Router } from '../http.js';
import crypto from 'node:crypto';
import { advisePots, POT_CATEGORY_LABELS } from '../pricing.js';
import { loadContext, listPacks, priceOrder, extraSettings, publicLines, publicOrder } from '../orders.js';
import { paymentMethods, createPayment, verifyPayment } from '../payments.js';
import { requireUser } from '../auth.js';
import { receiveImage, saveUpload, UPLOAD_ERROR, isUploadUrl } from '../uploads.js';
import { asyncRoute, text, tunisDay } from '../util.js';

// Champs jamais envoyés au client (prix d'achat = confidentiel).
const hidePrivate = ({ purchase_price, ...rest }) => rest;
const publicPack = ({ cost, profit, cost_parts, extra_cost, ...rest }) => ({ ...rest, items: rest.items.map(({ cost: c, ...i }) => i) });

export default function publicRoutes(db) {
  const r = Router();

  function reviewStats() {
    const rows = db.prepare("SELECT plant_id, COUNT(*) AS n, AVG(rating) AS avg FROM reviews WHERE status = 'publie' GROUP BY plant_id").all();
    return Object.fromEntries(rows.map((x) => [x.plant_id ?? 0, { count: x.n, avg: Math.round(x.avg * 10) / 10 }]));
  }

  /** Partie 1 — tout ce qu'il faut pour composer plante + pot côté client. */
  r.get('/catalog', (req, res) => {
    const ctx = loadContext(db);
    const extra = extraSettings(db);
    const advice = Object.fromEntries(ctx.plants.map((p) => [p.id, advisePots(p, ctx.pots, ctx.combos)]));
    res.json({
      shop_name: ctx.settings.shop_name,
      currency: ctx.settings.currency,
      whatsapp: process.env.WHATSAPP_NUMBER || '',
      gift_price: extra.gift_price,
      public_url: extra.public_url,
      facebook_url: extra.facebook_url,
      instagram_url: extra.instagram_url,
      payment_methods: paymentMethods(),
      pot_categories: POT_CATEGORY_LABELS,
      advice,
      plants: ctx.plants.map(hidePrivate),
      pots: ctx.pots.map(hidePrivate),
      packs: listPacks(db, ctx).map(publicPack),
      reviews: reviewStats(),
      combos: ctx.combos.map((c) => ({
        plant_id: c.plant_id,
        pot_id: c.pot_id,
        price: c.price,
        label: c.label,
        featured: c.featured,
        fit: c.fit,
        image_url: c.image_url,
      })),
    });
  });

  /** Partie 3 — dictionnaire d'entretien (toutes les plantes). */
  r.get('/dictionary', (req, res) => {
    const plants = db.prepare('SELECT * FROM plants WHERE variant_of IS NULL ORDER BY name').all();
    res.json(plants.map(({ purchase_price, stock_qty, ...rest }) => rest));
  });

  r.get('/dictionary/:id', (req, res) => {
    const p = db.prepare('SELECT * FROM plants WHERE id = ?').get(req.params.id);
    if (!p) return res.status(404).json({ error: 'Plante introuvable' });
    const { purchase_price, stock_qty, ...rest } = p;
    res.json(rest);
  });

  // ------------------------------ Commandes ------------------------------
  r.post('/orders', asyncRoute(async (req, res) => {
    const { items, gift_wrap, payment_method = 'livraison' } = req.body ?? {};
    const customer_name = text(req.body?.customer_name, 100);
    const phone = text(req.body?.phone, 30);
    const email = String(req.body?.email || req.user?.email || '').trim().slice(0, 150);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Adresse email invalide' });
    if (!customer_name || !phone) return res.status(400).json({ error: 'Nom et téléphone obligatoires' });
    if (!Array.isArray(items) || items.length === 0 || items.length > 50) return res.status(400).json({ error: 'Panier vide' });
    const method = paymentMethods().find((m) => m.id === payment_method);
    if (!method) return res.status(400).json({ error: 'Moyen de paiement indisponible' });

    const delivery_date = text(req.body?.delivery_date, 10) || null;
    if (delivery_date) {
      const real = /^\d{4}-\d\d-\d\d$/.test(delivery_date) && !Number.isNaN(Date.parse(delivery_date)) && new Date(delivery_date).toISOString().startsWith(delivery_date);
      if (!real || delivery_date < tunisDay(1) || delivery_date > tunisDay(365)) return res.status(400).json({ error: 'Choisis une date de livraison à partir de demain' });
    }

    let priced;
    try {
      priced = priceOrder(db, items, { gift_wrap: !!gift_wrap });
    } catch (e) {
      return res.status(400).json({ error: e.message });
    }
    const key = crypto.randomBytes(12).toString('hex');
    const id = db
      .prepare(
        `INSERT INTO orders (user_id, customer_name, phone, city, note, items, total, cost_total, gift_wrap, gift_message, delivery_date, payment_method, public_key, email)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
      )
      .run(
        req.user?.id ?? null, customer_name, phone, text(req.body?.city, 100), text(req.body?.note, 500),
        JSON.stringify(priced.lines), priced.total, priced.cost_total, gift_wrap ? 1 : 0, gift_wrap ? text(req.body?.gift_message, 300) : null, delivery_date, method.id, key, email || null
      ).lastInsertRowid;
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);

    let pay_url = null;
    if (method.online) {
      try {
        const p = await createPayment(method.id, order, req);
        db.prepare('UPDATE orders SET payment_ref = ? WHERE id = ?').run(p.ref, id);
        pay_url = p.url;
      } catch (e) {
        db.prepare("UPDATE orders SET payment_status = 'echec', note = COALESCE(note, '') || ? WHERE id = ?").run(`\n[paiement en ligne impossible : ${e.message}]`, id);
        return res.status(502).json({ error: `Paiement en ligne indisponible (${e.message}). Ta commande n°${id} est enregistrée : choisis le paiement en main propre ou réessaie.`, id, key });
      }
    }
    res.status(201).json({ id, key, total: priced.total, items: publicLines(priced.lines), payment_method: method.id, pay_url, payment_info: method.info || null });
  }));

  /** Suivi d'une commande par le client (lien secret). */
  r.get('/orders/:id', asyncRoute(async (req, res) => {
    const o = db.prepare('SELECT * FROM orders WHERE id = ? AND public_key = ?').get(req.params.id, String(req.query.k || ''));
    if (!o) return res.status(404).json({ error: 'Commande introuvable' });
    if (['flouci', 'konnect'].includes(o.payment_method) && o.payment_status === 'a_payer' && o.payment_ref) {
      try {
        const st = await verifyPayment(o.payment_method, o.payment_ref, Math.round(o.total * 1000));
        if (st !== o.payment_status) {
          db.prepare('UPDATE orders SET payment_status = ? WHERE id = ?').run(st, o.id);
          o.payment_status = st;
        }
      } catch {}
    }
    res.json({ ...publicOrder(o), payment_methods: paymentMethods() });
  }));

  // ------------------------------ Paiement ------------------------------
  // Seule la référence enregistrée à la création compte : celle de l'adresse peut venir d'un autre paiement.
  async function settle(order, ref) {
    if (ref && ref !== order.payment_ref) console.warn(`⚠️ Commande ${order.id} : référence de paiement inattendue, ignorée.`);
    const online = ['flouci', 'konnect'].includes(order.payment_method);
    if (!online || !order.payment_ref || order.payment_status === 'paye') return order.payment_status;
    const st = await verifyPayment(order.payment_method, order.payment_ref, Math.round(order.total * 1000));
    db.prepare('UPDATE orders SET payment_status = ? WHERE id = ?').run(st, order.id);
    return st;
  }

  /** Retour du client après paiement (Flouci / Konnect) puis redirection vers la page de suivi. */
  r.get('/payments/return', asyncRoute(async (req, res) => {
    const o = db.prepare('SELECT * FROM orders WHERE id = ? AND public_key = ?').get(req.query.order, String(req.query.k || ''));
    if (!o) return res.status(404).send('Commande introuvable');
    try {
      await settle(o, req.query.payment_ref || req.query.payment_id);
    } catch {}
    res.redirect(`/commande/${o.id}?k=${o.public_key}`);
  }));

  /** Notification serveur Flouci (webhook version 1 : GET). */
  r.get('/payments/flouci/webhook', asyncRoute(async (req, res) => {
    const o = db.prepare('SELECT * FROM orders WHERE id = ? AND public_key = ?').get(req.query.order, String(req.query.k || ''));
    if (!o) return res.status(404).json({ ok: false });
    try {
      res.json({ ok: true, status: await settle(o, req.query.payment_id) });
    } catch {
      res.status(502).json({ ok: false });
    }
  }));

  // ------------------------------ Avis clients ------------------------------
  r.get('/reviews', (req, res) => {
    const plantId = Number(req.query.plant_id) || null;
    const rows = db
      .prepare(
        `SELECT r.id, r.plant_id, r.rating, r.comment, r.image_url, r.verified, r.created_at, u.name AS author, u.avatar_url, p.name AS plant_name
         FROM reviews r LEFT JOIN users u ON u.id = r.user_id LEFT JOIN plants p ON p.id = r.plant_id
         WHERE r.status = 'publie' ${plantId ? 'AND r.plant_id = ?' : ''}
         ORDER BY r.created_at DESC LIMIT ?`
      )
      .all(...(plantId ? [plantId] : []), Math.min(50, Number(req.query.limit) || 12));
    res.json(rows.map((x) => ({ ...x, author: x.author ? x.author.split(' ')[0] + (x.author.split(' ')[1] ? ' ' + x.author.split(' ')[1][0] + '.' : '') : 'Client' })));
  });

  r.post('/reviews', requireUser, (req, res) => {
    const { plant_id, rating, comment, image_url } = req.body ?? {};
    const stars = Number(rating);
    if (!(stars >= 1 && stars <= 5)) return res.status(400).json({ error: 'Note entre 1 et 5' });
    if (!comment?.trim() && !image_url) return res.status(400).json({ error: 'Écris un commentaire ou ajoute une photo' });
    if (image_url && !isUploadUrl(image_url)) return res.status(400).json({ error: 'Photo invalide' });
    const today = db.prepare("SELECT COUNT(*) AS n FROM reviews WHERE user_id = ? AND created_at > datetime('now', '-1 day')").get(req.user.id).n;
    if (today >= 5) return res.status(429).json({ error: 'Maximum 5 avis par jour' });
    const pid = Number(plant_id) || null;
    const verified = pid
      ? db.prepare("SELECT 1 FROM orders WHERE user_id = ? AND status IN ('confirmée','en_preparation','prete','livrée') AND items LIKE ?").get(req.user.id, `%"plant_id":${pid},%`) ? 1 : 0
      : 0;
    const id = db
      .prepare('INSERT INTO reviews (user_id, plant_id, rating, comment, image_url, verified) VALUES (?,?,?,?,?,?)')
      .run(req.user.id, pid, stars, (comment || '').trim().slice(0, 1000), image_url || null, verified).lastInsertRowid;
    res.status(201).json({ id, status: 'en_attente' });
  });

  r.post('/reviews/upload', requireUser, receiveImage(), asyncRoute(async (req, res, next) => {
    if (!req.file) return res.status(400).json({ error: UPLOAD_ERROR });
    try { res.status(201).json({ url: await saveUpload(req.file) }); } catch (e) { next(e); }
  }));

  return r;
}
