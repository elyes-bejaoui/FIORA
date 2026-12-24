import { Router } from '../http.js';
import { receiveImage, saveUpload, UPLOAD_ERROR } from '../uploads.js';
import crypto from 'node:crypto';
import financeRoutes from './finance.js';
import facebookRoutes from './facebook.js';
import { businessAdmin, b2bSettings } from './business.js';
import { sendMail, readyEmail, mailConfigured } from '../mailer.js';
import { requireAdmin, publicUser } from '../auth.js';
import { refreshPhotos } from '../photos.js';
import { getSettings } from '../db.js';
import { asyncRoute } from '../util.js';
import { buildCombinations, realCost } from '../pricing.js';
import { loadContext, listPacks, syncStock, lowStock, extraSettings } from '../orders.js';
import { PLANT_COLS, POT_COLS } from '../seed.js';

const NUMERIC = new Set(['price', 'active', 'featured', 'purchase_price', 'stock_qty', 'in_shop', 'difficulty', 'diameter_cm', 'has_drainage', 'height_buy', 'height_adult', 'width_adult', 'variant_of']);

/** Garde seulement les colonnes autorisées et convertit les nombres. */
function pick(body, cols) {
  const out = {};
  for (const c of cols) {
    if (!(c in (body ?? {}))) continue;
    let v = body[c];
    if (NUMERIC.has(c)) v = v === '' || v === null || v === undefined ? null : Number(v);
    else if (typeof v === 'string') v = v.trim();
    if (['placement', 'placement_alt', 'habit', 'model', 'variant_name', 'swatch', 'flower_color', 'shape', 'best_for', 'color_name', 'cycle'].includes(c) && !v) v = c === 'shape' ? 'cone' : null;
    out[c] = v;
  }
  return out;
}

export default function adminRoutes(db) {
  const r = Router();
  r.use(requireAdmin);
  r.use(financeRoutes(db));
  r.use(facebookRoutes());
  r.use(businessAdmin(db));

  /** Partie 2 — vue complète des coûts. */
  r.get('/overview', (req, res) => {
    const settings = getSettings(db);
    const plants = db.prepare('SELECT * FROM plants ORDER BY in_shop DESC, name').all();
    const pots = db.prepare('SELECT * FROM pots ORDER BY purchase_price').all();
    const overrides = db.prepare('SELECT * FROM compositions').all();
    const photos = db.prepare('SELECT * FROM composition_photos').all();
    const shopPlants = plants.filter((p) => p.in_shop);
    const shopPots = pots.filter((p) => p.in_shop);
    const combos = buildCombinations(shopPlants, shopPots, overrides, settings, photos);

    const plantStockValue = plants.reduce((s, p) => s + p.purchase_price * p.stock_qty, 0);
    const potStockValue = pots.reduce((s, p) => s + p.purchase_price * (p.stock_qty || 0), 0);
    const newOrders = db.prepare("SELECT COUNT(*) AS n FROM orders WHERE status = 'nouvelle'").get().n;

    // Meilleure composition (bénéfice max) pour chaque plante en stock.
    const best = shopPlants
      .filter((p) => p.stock_qty > 0)
      .map((p) => {
        // Priorité aux prix que tu as fixés toi-même, sinon aux pots de bonne taille.
        const mine = combos.filter((c) => c.plant_id === p.id);
        const custom = mine.filter((c) => c.is_custom_price);
        const goodFit = mine.filter((c) => c.fit.level !== 'attention');
        const top = [...(custom.length ? custom : goodFit.length ? goodFit : mine)].sort((a, b) => b.profit - a.profit)[0];
        return top ? { ...top, stock_qty: p.stock_qty, potential_profit: Math.round(top.profit * p.stock_qty * 100) / 100 } : null;
      })
      .filter(Boolean);

    res.json({
      settings: { ...settings, ...extraSettings(db), ...b2bSettings(db) },
      low_stock: lowStock(db),
      packs: listPacks(db, loadContext(db), { activeOnly: false }),
      plants,
      pots,
      combos,
      best,
      stats: {
        plants_in_stock: plants.reduce((s, p) => s + p.stock_qty, 0),
        plant_stock_value: Math.round(plantStockValue * 100) / 100,
        pot_stock_value: Math.round(potStockValue * 100) / 100,
        potential_profit: Math.round(best.reduce((s, b) => s + b.potential_profit, 0) * 100) / 100,
        new_orders: newOrders,
        users: db.prepare('SELECT COUNT(*) AS n FROM users').get().n,
        pending_reviews: db.prepare("SELECT COUNT(*) AS n FROM reviews WHERE status = 'en_attente'").get().n,
      },
    });
  });

  // ------------------------------ Plantes ------------------------------
  r.post('/plants', (req, res) => {
    const data = pick(req.body, PLANT_COLS);
    if (!data.name) return res.status(400).json({ error: 'Le nom est obligatoire' });
    const cols = Object.keys(data);
    const info = db.prepare(`INSERT INTO plants (${cols.join(',')}) VALUES (${cols.map((c) => '@' + c).join(',')})`).run(data);
    res.status(201).json(db.prepare('SELECT * FROM plants WHERE id = ?').get(info.lastInsertRowid));
  });

  r.put('/plants/:id', (req, res) => {
    const data = pick(req.body, PLANT_COLS);
    if ('wiki_title' in data) {
      const old = db.prepare('SELECT wiki_title FROM plants WHERE id = ?').get(req.params.id);
      if (old && old.wiki_title !== data.wiki_title) db.prepare('UPDATE plants SET wiki_image = NULL, wiki_page = NULL WHERE id = ?').run(req.params.id);
    }
    const cols = Object.keys(data);
    if (!cols.length) return res.status(400).json({ error: 'Rien à modifier' });
    const info = db
      .prepare(`UPDATE plants SET ${cols.map((c) => `${c} = @${c}`).join(', ')}, updated_at = datetime('now') WHERE id = @id`)
      .run({ ...data, id: Number(req.params.id) });
    if (!info.changes) return res.status(404).json({ error: 'Plante introuvable' });
    res.json(db.prepare('SELECT * FROM plants WHERE id = ?').get(req.params.id));
  });

  r.delete('/plants/:id', (req, res) => {
    db.prepare('DELETE FROM plants WHERE id = ?').run(req.params.id);
    res.status(204).end();
  });

  // -------------------------------- Pots --------------------------------
  r.post('/pots', (req, res) => {
    const data = pick(req.body, POT_COLS);
    if (!data.name) return res.status(400).json({ error: 'Le nom est obligatoire' });
    const cols = Object.keys(data);
    const info = db.prepare(`INSERT INTO pots (${cols.join(',')}) VALUES (${cols.map((c) => '@' + c).join(',')})`).run(data);
    res.status(201).json(db.prepare('SELECT * FROM pots WHERE id = ?').get(info.lastInsertRowid));
  });

  r.put('/pots/:id', (req, res) => {
    const data = pick(req.body, POT_COLS);
    const cols = Object.keys(data);
    if (!cols.length) return res.status(400).json({ error: 'Rien à modifier' });
    const info = db.prepare(`UPDATE pots SET ${cols.map((c) => `${c} = @${c}`).join(', ')} WHERE id = @id`).run({ ...data, id: Number(req.params.id) });
    if (!info.changes) return res.status(404).json({ error: 'Pot introuvable' });
    res.json(db.prepare('SELECT * FROM pots WHERE id = ?').get(req.params.id));
  });

  r.delete('/pots/:id', (req, res) => {
    db.prepare('DELETE FROM pots WHERE id = ?').run(req.params.id);
    res.status(204).end();
  });

  // ------------------------- Prix des combinaisons -------------------------
  r.put('/compositions', (req, res) => {
    const { plant_id, pot_id, sale_price, label, featured } = req.body ?? {};
    const price = Number(sale_price);
    if (!plant_id || !pot_id || !(price > 0)) return res.status(400).json({ error: 'Plante, pot et prix valides requis' });
    db.prepare(
      `INSERT INTO compositions (plant_id, pot_id, sale_price, label, featured) VALUES (?,?,?,?,?)
       ON CONFLICT(plant_id, pot_id) DO UPDATE SET sale_price = excluded.sale_price, label = excluded.label, featured = excluded.featured`
    ).run(plant_id, pot_id, price, label || null, featured ? 1 : 0);
    res.json({ ok: true });
  });

  r.delete('/compositions', (req, res) => {
    db.prepare('DELETE FROM compositions WHERE plant_id = ? AND pot_id = ?').run(req.query.plant_id, req.query.pot_id);
    res.status(204).end();
  });

  /** Photo réelle d'une composition (plante + pot). image_url vide = supprimer. */
  r.put('/composition-photo', (req, res) => {
    const { plant_id, pot_id, image_url } = req.body ?? {};
    if (!plant_id || !pot_id) return res.status(400).json({ error: 'Plante et pot requis' });
    if (!image_url) db.prepare('DELETE FROM composition_photos WHERE plant_id = ? AND pot_id = ?').run(plant_id, pot_id);
    else
      db.prepare(
        'INSERT INTO composition_photos (plant_id, pot_id, image_url) VALUES (?,?,?) ON CONFLICT(plant_id, pot_id) DO UPDATE SET image_url = excluded.image_url'
      ).run(plant_id, pot_id, image_url);
    res.json({ ok: true });
  });

  /** Recherche des photos réelles sur Wikipédia. */
  r.post('/refresh-photos', asyncRoute(async (req, res) => {
    try {
      res.json(await refreshPhotos(db, { force: !!req.body?.force }));
    } catch (e) {
      res.status(502).json({ error: 'Impossible de joindre Wikipédia : ' + e.message });
    }
  }));

  // ------------------------------- Comptes -------------------------------
  const userStats = `
    SELECT u.*,
      (SELECT COUNT(*) FROM orders o WHERE o.user_id = u.id) AS orders_count,
      (SELECT COALESCE(SUM(total), 0) FROM orders o WHERE o.user_id = u.id AND o.status != 'annulée') AS total_spent,
      (SELECT MAX(created_at) FROM orders o WHERE o.user_id = u.id) AS last_order_at
    FROM users u`;
  const fullUser = (u) => ({
    ...publicUser(u),
    is_blocked: !!u.is_blocked,
    login_count: u.login_count,
    last_login_at: u.last_login_at,
    orders_count: u.orders_count,
    total_spent: u.total_spent,
    last_order_at: u.last_order_at,
  });

  r.get('/users', (req, res) => {
    res.json(db.prepare(`${userStats} ORDER BY u.created_at DESC`).all().map(fullUser));
  });

  r.get('/users/:id', (req, res) => {
    const u = db.prepare(`${userStats} WHERE u.id = ?`).get(req.params.id);
    if (!u) return res.status(404).json({ error: 'Compte introuvable' });
    const orders = db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC').all(u.id).map((o) => ({ ...o, items: JSON.parse(o.items) }));
    const sessions = db.prepare("SELECT user_agent, created_at, expires_at FROM sessions WHERE user_id = ? AND expires_at > datetime('now') ORDER BY created_at DESC").all(u.id);
    res.json({ user: fullUser(u), orders, sessions });
  });

  r.patch('/users/:id', (req, res) => {
    const id = Number(req.params.id);
    const { role, is_blocked } = req.body ?? {};
    if (id === req.user.id && (role === 'client' || is_blocked)) {
      return res.status(400).json({ error: 'Tu ne peux pas retirer tes propres droits ni bloquer ton compte' });
    }
    if (role && !['client', 'admin'].includes(role)) return res.status(400).json({ error: 'Rôle invalide' });
    if (role) db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, id);
    if (is_blocked !== undefined) {
      db.prepare('UPDATE users SET is_blocked = ? WHERE id = ?').run(is_blocked ? 1 : 0, id);
      if (is_blocked) db.prepare('DELETE FROM sessions WHERE user_id = ?').run(id);
    }
    res.json({ ok: true });
  });

  r.delete('/users/:id', (req, res) => {
    if (Number(req.params.id) === req.user.id) return res.status(400).json({ error: 'Tu ne peux pas supprimer ton propre compte ici' });
    db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
    res.status(204).end();
  });

  // ------------------------------ Réglages ------------------------------
  r.put('/settings', (req, res) => {
    const allowed = ['substrate_cost', 'overhead_pct', 'markup', 'labor_cost', 'packaging_cost', 'currency', 'shop_name', 'gift_price', 'gift_cost', 'low_stock', 'public_url', 'facebook_url', 'instagram_url', 'cash_start', 'b2b_price_essentiel', 'b2b_price_confort', 'b2b_price_premium', 'b2b_zone'];
    const keys = allowed.filter((k) => req.body?.[k] !== undefined);
    // On vérifie tout avant d'enregistrer quoi que ce soit.
    for (const k of keys) {
      if (['substrate_cost', 'overhead_pct', 'markup', 'labor_cost', 'packaging_cost', 'gift_price', 'gift_cost', 'low_stock', 'cash_start'].includes(k) && !(Number(req.body[k]) >= 0)) {
        return res.status(400).json({ error: `Valeur invalide pour ${k}` });
      }
    }
    const stmt = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');
    for (const k of keys) stmt.run(k, String(req.body[k]).slice(0, 300));
    res.json({ ...getSettings(db), ...extraSettings(db), ...b2bSettings(db) });
  });

  /** Simulateur : coût d'une combinaison avec des prix libres. */
  r.post('/simulate', (req, res) => {
    const settings = getSettings(db);
    const cost = realCost({ purchase_price: Number(req.body?.plant_price) || 0 }, { purchase_price: Number(req.body?.pot_price) || 0 }, settings);
    res.json({ cost });
  });

  // ------------------------------ Commandes ------------------------------
  r.get('/orders', (req, res) => {
    const rows = db
      .prepare('SELECT o.*, u.email AS user_email FROM orders o LEFT JOIN users u ON u.id = o.user_id ORDER BY o.created_at DESC LIMIT 200')
      .all();
    res.json(rows.map((o) => ({ ...o, items: JSON.parse(o.items) })));
  });

  /** Envoie l'email « commande prête » au client. */
  async function notifyReady(orderId, req) {
    const o = db.prepare('SELECT o.*, u.email AS user_email FROM orders o LEFT JOIN users u ON u.id = o.user_id WHERE o.id = ?').get(orderId);
    const to = o?.email || o?.user_email;
    if (!to) return { skipped: true, reason: 'Pas d’adresse email pour ce client' };
    if (!mailConfigured()) return { skipped: true, reason: 'Envoi d’email non configuré (voir README)' };
    // Adresse de l'app vue par l'admin (Origin du navigateur), sinon PUBLIC_URL / hôte du serveur.
    const base = (process.env.PUBLIC_URL || req.get('origin') || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
    const { subject, html, text } = readyEmail(o, { link: `${base}/commande/${o.id}?k=${o.public_key}` });
    try {
      await sendMail({ to, subject, html, text });
      db.prepare("UPDATE orders SET ready_mail_at = datetime('now') WHERE id = ?").run(o.id);
      return { sent: true, to };
    } catch (e) {
      return { error: e.message, to };
    }
  }

  r.post('/orders/:id/notify-ready', asyncRoute(async (req, res) => {
    res.json({ mail: await notifyReady(Number(req.params.id), req) });
  }));

  r.post('/mail/test', asyncRoute(async (req, res) => {
    const to = String(req.body?.to || req.user.email);
    try {
      await sendMail({ to, subject: 'Test FIORA ✓', text: 'L’envoi d’emails de FIORA fonctionne 🌿', html: '<p>L’envoi d’emails de <strong>FIORA</strong> fonctionne 🌿</p>' });
      res.json({ ok: true, to });
    } catch (e) {
      res.status(502).json({ error: e.message });
    }
  }));

  r.patch('/orders/:id', asyncRoute(async (req, res) => {
    const { status, payment_status } = req.body ?? {};
    const before = db.prepare('SELECT status, ready_mail_at FROM orders WHERE id = ?').get(req.params.id);
    if (!before) return res.status(404).json({ error: 'Commande introuvable' });
    let mail = null;
    if (status !== undefined) {
      if (!['nouvelle', 'confirmée', 'en_preparation', 'prete', 'livrée', 'annulée'].includes(status)) return res.status(400).json({ error: 'Statut invalide' });
      db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, req.params.id);
      syncStock(db, req.params.id); // stock automatique
      // Email automatique quand la commande devient « prête » (une seule fois)
      if (status === 'prete' && before.status !== 'prete' && !before.ready_mail_at) mail = await notifyReady(Number(req.params.id), req);
    }
    if (payment_status !== undefined) {
      if (!['a_payer', 'paye', 'echec'].includes(payment_status)) return res.status(400).json({ error: 'Statut de paiement invalide' });
      db.prepare('UPDATE orders SET payment_status = ? WHERE id = ?').run(payment_status, req.params.id);
    }
    res.json({ ok: true, low_stock: lowStock(db), mail });
  }));

  /**
   * Vente directe déjà faite (en main propre, Facebook, connaissance…).
   * Enregistrée comme « vendue / remise » et payée : le stock baisse tout de suite
   * et elle compte dans l'onglet Ventes.
   */
  r.post('/orders/manual', (req, res) => {
    const { date, customer_name, phone, channel = 'direct', note, lines } = req.body ?? {};
    if (!Array.isArray(lines) || !lines.length) return res.status(400).json({ error: 'Ajoute au moins une plante vendue' });
    const ctx = loadContext(db, { shopOnly: false });
    const items = [];
    for (const l of lines) {
      const plant = ctx.plants.find((p) => p.id === Number(l.plant_id));
      const pot = ctx.pots.find((p) => p.id === Number(l.pot_id));
      const qty = Math.max(1, Math.min(100, Number(l.qty) || 1));
      const price = Number(l.unit_price);
      if (!plant || !pot) return res.status(400).json({ error: 'Plante ou pot introuvable' });
      if (!(price >= 0)) return res.status(400).json({ error: `Prix invalide pour ${plant.name}` });
      items.push({ type: 'compo', plant_id: plant.id, pot_id: pot.id, plant: plant.name, pot: pot.name, price, cost: realCost(plant, pot, ctx.settings), qty });
    }
    const total = Math.round(items.reduce((s, l) => s + l.price * l.qty, 0) * 100) / 100;
    const cost = Math.round(items.reduce((s, l) => s + l.cost * l.qty, 0) * 100) / 100;
    const when = /^\d{4}-\d{2}-\d{2}$/.test(date || '') ? `${date} 12:00:00` : null;
    const ch = ['direct', 'facebook', 'instagram', 'whatsapp', 'site', 'autre'].includes(channel) ? channel : 'autre';

    // Avertissement si le stock enregistré était insuffisant (la vente a déjà eu lieu : on l'enregistre quand même)
    const warnings = [];
    const need = new Map();
    for (const l of items) need.set(l.plant_id, (need.get(l.plant_id) || 0) + l.qty);
    for (const [id, q] of need) {
      const p = ctx.plants.find((x) => x.id === id);
      if (p.stock_qty < q) warnings.push(`${p.name} : ${q} vendue(s) mais ${p.stock_qty} en stock → stock mis à 0`);
    }

    const id = db
      .prepare(
        `INSERT INTO orders (customer_name, phone, note, items, total, cost_total, status, payment_method, payment_status, public_key, channel, created_at)
         VALUES (?,?,?,?,?,?,'livrée','livraison','paye',?,?, COALESCE(?, datetime('now')))`
      )
      .run((customer_name || '').trim() || 'Vente directe', (phone || '').trim(), (note || '').slice(0, 500), JSON.stringify(items), total, cost, crypto.randomBytes(12).toString('hex'), ch, when)
      .lastInsertRowid;
    syncStock(db, id);
    res.status(201).json({ id, total, cost, profit: Math.round((total - cost) * 100) / 100, warnings });
  });

  // -------------------------------- Packs --------------------------------
  // Coupe mixte : pot_id rempli → toutes les plantes vont dans ce pot
  const sharedPot = (b) => (Number(b.pot_id) > 0 && db.prepare('SELECT id FROM pots WHERE id = ?').get(Number(b.pot_id)) ? Number(b.pot_id) : null);
  const savePackItems = (id, items, potId = null) => {
    db.prepare('DELETE FROM pack_items WHERE pack_id = ?').run(id);
    const ins = db.prepare('INSERT INTO pack_items (pack_id, plant_id, pot_id, qty) VALUES (?,?,?,?) ON CONFLICT DO UPDATE SET qty = qty + excluded.qty');
    for (const it of items) ins.run(id, Number(it.plant_id), potId ?? Number(it.pot_id), Math.max(1, Number(it.qty) || 1));
  };
  const validPack = (b) => b?.name?.trim() && Number(b.price) > 0 && Array.isArray(b.items) && b.items.length > 0 && !(Number(b.extra_cost) < 0);

  // Création déjà montée : nombre de pièces prêtes ; vide = préparée à la commande
  const readyStock = (v) => (v == null || v === '' ? null : Math.max(0, Math.floor(Number(v)) || 0));

  r.post('/packs', (req, res) => {
    if (!validPack(req.body)) return res.status(400).json({ error: 'Nom, prix et au moins une composition requis' });
    const { name, description, price, image_url, active = 1, featured = 0, items } = req.body;
    const id = db.transaction(() => {
      const potId = sharedPot(req.body);
      const id = db.prepare('INSERT INTO packs (name, description, price, image_url, active, featured, pot_id, extra_cost, stock_qty) VALUES (?,?,?,?,?,?,?,?,?)')
        .run(name.trim(), description || null, Number(price), image_url || null, active ? 1 : 0, featured ? 1 : 0, potId, potId ? Number(req.body.extra_cost) || 0 : 0, readyStock(req.body.stock_qty)).lastInsertRowid;
      savePackItems(id, items, potId);
      return id;
    })();
    res.status(201).json({ id });
  });

  r.put('/packs/:id', (req, res) => {
    if (!validPack(req.body)) return res.status(400).json({ error: 'Nom, prix et au moins une composition requis' });
    const { name, description, price, image_url, active = 1, featured = 0, items } = req.body;
    db.transaction(() => {
      const potId = sharedPot(req.body);
      db.prepare('UPDATE packs SET name = ?, description = ?, price = ?, image_url = ?, active = ?, featured = ?, pot_id = ?, extra_cost = ?, stock_qty = ? WHERE id = ?')
        .run(name.trim(), description || null, Number(price), image_url || null, active ? 1 : 0, featured ? 1 : 0, potId, potId ? Number(req.body.extra_cost) || 0 : 0, readyStock(req.body.stock_qty), req.params.id);
      savePackItems(Number(req.params.id), items, potId);
    })();
    res.json({ ok: true });
  });

  r.delete('/packs/:id', (req, res) => {
    db.prepare('DELETE FROM packs WHERE id = ?').run(req.params.id);
    res.status(204).end();
  });

  // ------------------------------- Ventes -------------------------------
  r.get('/sales', (req, res) => {
    const period = String(req.query.period || 'month');
    const since = {
      month: "datetime('now', 'start of month')",
      '30': "datetime('now', '-30 days')",
      '90': "datetime('now', '-90 days')",
      year: "datetime('now', 'start of year')",
      all: "'1970-01-01'",
    }[period] || "datetime('now', 'start of month')";

    const ctx = loadContext(db, { shopOnly: false });
    const costOf = (o) => {
      if (o.cost_total != null) return o.cost_total;
      // anciennes commandes : coût recalculé avec les prix actuels
      return JSON.parse(o.items).reduce((s, l) => {
        const c = ctx.combos.find((x) => x.plant_id === l.plant_id && x.pot_id === l.pot_id);
        return s + (c ? c.cost : 0) * l.qty;
      }, 0);
    };
    const all = db.prepare(`SELECT * FROM orders WHERE created_at >= ${since} ORDER BY created_at`).all();
    const sold = all.filter((o) => ['confirmée', 'en_preparation', 'prete', 'livrée'].includes(o.status));
    const pending = all.filter((o) => o.status === 'nouvelle');
    const revenue = sold.reduce((s, o) => s + o.total, 0);
    const cost = sold.reduce((s, o) => s + costOf(o), 0);

    const byPlant = new Map();
    const byCompo = new Map();
    const byPack = new Map();
    for (const o of sold) {
      for (const l of JSON.parse(o.items)) {
        if (l.type === 'pack') {
          const k = l.plant;
          const e = byPack.get(k) || { name: k, qty: 0, revenue: 0 };
          e.qty += l.qty; e.revenue += l.price * l.qty; byPack.set(k, e);
          for (const c of l.contents || []) {
            const p = ctx.plants.find((x) => x.id === c.plant_id);
            const e2 = byPlant.get(c.plant_id) || { plant_id: c.plant_id, name: p?.name ?? '?', emoji: p?.emoji, qty: 0, revenue: 0 };
            e2.qty += c.qty * l.qty; byPlant.set(c.plant_id, e2);
          }
          continue;
        }
        const e = byPlant.get(l.plant_id) || { plant_id: l.plant_id, name: l.plant, emoji: ctx.plants.find((x) => x.id === l.plant_id)?.emoji, qty: 0, revenue: 0 };
        e.qty += l.qty; e.revenue += l.price * l.qty; byPlant.set(l.plant_id, e);
        const ck = `${l.plant} + ${l.pot}`;
        const c = byCompo.get(ck) || { name: ck, qty: 0, revenue: 0, profit: 0 };
        c.qty += l.qty; c.revenue += l.price * l.qty; c.profit += (l.price - (l.cost ?? 0)) * l.qty; byCompo.set(ck, c);
      }
    }

    // Plantes en stock qui ne se vendent pas (aucune vente sur 30 jours)
    const recent = db.prepare("SELECT items FROM orders WHERE status IN ('confirmée','en_preparation','prete','livrée') AND created_at >= datetime('now','-30 days')").all();
    const soldRecently = new Set();
    for (const o of recent) for (const l of JSON.parse(o.items)) {
      if (l.plant_id) soldRecently.add(l.plant_id);
      for (const c of l.contents || []) soldRecently.add(c.plant_id);
    }
    const slow = ctx.plants
      .filter((p) => p.in_shop && p.stock_qty > 0 && !soldRecently.has(p.id))
      .map((p) => ({ plant_id: p.id, name: p.name, emoji: p.emoji, stock_qty: p.stock_qty, value: Math.round(p.stock_qty * p.purchase_price * 100) / 100 }));

    // 12 derniers mois
    const monthly = db
      .prepare(
        `SELECT strftime('%Y-%m', created_at) AS month, COUNT(*) AS orders, SUM(total) AS revenue, SUM(COALESCE(cost_total, 0)) AS cost
         FROM orders WHERE status IN ('confirmée','en_preparation','prete','livrée') AND created_at >= datetime('now', 'start of month', '-11 months')
         GROUP BY month ORDER BY month`
      )
      .all();

    const r2 = (n) => Math.round(n * 100) / 100;
    res.json({
      period,
      revenue: r2(revenue),
      cost: r2(cost),
      profit: r2(revenue - cost),
      margin_pct: revenue ? Math.round(((revenue - cost) / revenue) * 100) : 0,
      orders: sold.length,
      pending_orders: pending.length,
      pending_revenue: r2(pending.reduce((s, o) => s + o.total, 0)),
      cancelled: all.filter((o) => o.status === 'annulée').length,
      avg_basket: sold.length ? r2(revenue / sold.length) : 0,
      gift_wraps: sold.filter((o) => o.gift_wrap).length,
      channels: Object.entries(sold.reduce((m, o) => {
        const k = o.channel || 'site';
        m[k] = m[k] || { count: 0, revenue: 0 };
        m[k].count++;
        m[k].revenue += o.total;
        return m;
      }, {})).map(([channel, v]) => ({ channel, ...v, revenue: r2(v.revenue) })).sort((a, b) => b.revenue - a.revenue),
      payments: Object.entries(sold.reduce((m, o) => ((m[o.payment_method] = (m[o.payment_method] || 0) + 1), m), {})).map(([method, count]) => ({ method, count })),
      top_plants: [...byPlant.values()].sort((a, b) => b.qty - a.qty).slice(0, 10),
      top_compos: [...byCompo.values()].map((c) => ({ ...c, profit: r2(c.profit) })).sort((a, b) => b.qty - a.qty).slice(0, 10),
      packs: [...byPack.values()],
      slow,
      monthly: monthly.map((m) => ({ ...m, revenue: r2(m.revenue), profit: r2(m.revenue - m.cost) })),
    });
  });

  // ------------------------------ Avis clients ------------------------------
  r.get('/reviews', (req, res) => {
    const rows = db
      .prepare(
        `SELECT r.*, u.name AS author, u.email AS author_email, p.name AS plant_name
         FROM reviews r LEFT JOIN users u ON u.id = r.user_id LEFT JOIN plants p ON p.id = r.plant_id
         ORDER BY (r.status = 'en_attente') DESC, r.created_at DESC LIMIT 300`
      )
      .all();
    res.json(rows);
  });

  r.patch('/reviews/:id', (req, res) => {
    const st = req.body?.status;
    if (!['en_attente', 'publie', 'refuse'].includes(st)) return res.status(400).json({ error: 'Statut invalide' });
    db.prepare('UPDATE reviews SET status = ? WHERE id = ?').run(st, req.params.id);
    res.json({ ok: true });
  });

  r.delete('/reviews/:id', (req, res) => {
    db.prepare('DELETE FROM reviews WHERE id = ?').run(req.params.id);
    res.status(204).end();
  });

  // ------------------------------- Photos -------------------------------
  r.post('/upload', receiveImage(), asyncRoute(async (req, res, next) => {
    if (!req.file) return res.status(400).json({ error: UPLOAD_ERROR });
    try { res.status(201).json({ url: await saveUpload(req.file) }); } catch (e) { next(e); }
  }));

  return r;
}
