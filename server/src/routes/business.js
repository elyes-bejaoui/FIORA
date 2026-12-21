// =====================================================================
// 1) Demandes de plantes absentes de la boutique (« La demander à FIORA »)
// 2) Offre entreprises : demandes de devis des bureaux, cafés, restaurants…
// =====================================================================
import { Router } from '../http.js';
import { asyncRoute } from '../util.js';
import { sendMail, mailConfigured } from '../mailer.js';

export const B2B_TYPES = {
  bureau: 'Bureau / open space',
  cafe: 'Café / salon de thé',
  restaurant: 'Restaurant',
  hotel: 'Hôtel / maison d’hôtes',
  sante: 'Cabinet médical / clinique',
  commerce: 'Boutique / showroom',
  autre: 'Autre',
};
export const B2B_FORMULAS = { essentiel: 'Essentiel', confort: 'Confort', premium: 'Premium', sur_mesure: 'Sur mesure' };
export const B2B_STATUS = ['nouveau', 'contacte', 'devis', 'signe', 'perdu'];

const clean = (v, n = 200) => String(v ?? '').trim().slice(0, n);

/** Paramètres modifiables de l'offre entreprises (Coûts → Réglages). */
export function b2bSettings(db) {
  const get = (k) => db.prepare('SELECT value FROM settings WHERE key = ?').get(k)?.value ?? '';
  return {
    b2b_price_essentiel: get('b2b_price_essentiel'),
    b2b_price_confort: get('b2b_price_confort'),
    b2b_price_premium: get('b2b_price_premium'),
    b2b_zone: get('b2b_zone') || 'Carthage, La Marsa, Sidi Bou Saïd, Gammarth, Le Kram, La Goulette',
  };
}

function adminEmails() {
  const list = (process.env.ADMIN_EMAILS || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!list.length && process.env.SMTP_USER) list.push(process.env.SMTP_USER);
  return list;
}

export function businessPublic(db) {
  const r = Router();

  // Un clic sur « La demander à FIORA » (compté une fois par visiteur, plante et jour)
  r.post('/plant-requests', (req, res) => {
    const plantId = Number(req.body?.plant_id);
    if (!plantId || !db.prepare('SELECT 1 FROM plants WHERE id = ?').get(plantId)) return res.status(400).json({ error: 'Plante inconnue' });
    const visitor = clean(req.body?.visitor, 40) || req.ip;
    const recent = db
      .prepare("SELECT 1 FROM plant_requests WHERE plant_id = ? AND visitor = ? AND created_at > datetime('now', '-1 day')")
      .get(plantId, visitor);
    if (!recent) {
      db.prepare('INSERT INTO plant_requests (plant_id, occasion, source, visitor, user_id) VALUES (?,?,?,?,?)').run(
        plantId, clean(req.body?.occasion, 40) || null, clean(req.body?.source, 30) || null, visitor, req.user?.id ?? null,
      );
    }
    res.status(204).end();
  });

  r.get('/business-info', (req, res) => {
    const fb = db.prepare("SELECT value FROM settings WHERE key = 'facebook_url'").get()?.value || '';
    res.json({ ...b2bSettings(db), types: B2B_TYPES, formulas: B2B_FORMULAS, whatsapp: process.env.WHATSAPP_NUMBER || '', facebook_url: fb });
  });

  // Demande de devis entreprise
  r.post('/business-requests', asyncRoute(async (req, res) => {
    const b = req.body || {};
    const data = {
      company: clean(b.company, 120),
      business_type: B2B_TYPES[b.business_type] ? b.business_type : 'autre',
      contact_name: clean(b.contact_name, 100),
      phone: clean(b.phone, 30),
      email: clean(b.email || req.user?.email, 150),
      city: clean(b.city, 100),
      space_size: clean(b.space_size, 30),
      plants_count: Math.max(0, Math.min(1000, Number(b.plants_count) || 0)) || null,
      light: clean(b.light, 30),
      formula: B2B_FORMULAS[b.formula] ? b.formula : 'sur_mesure',
      message: clean(b.message, 1500),
    };
    if (!data.company || !data.contact_name || data.phone.replace(/\D/g, '').length < 8) {
      return res.status(400).json({ error: 'Merci d’indiquer le nom de l’établissement, ton nom et un numéro de téléphone valide.' });
    }
    if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) return res.status(400).json({ error: 'Adresse email invalide.' });
    const today = db.prepare("SELECT COUNT(*) AS n FROM b2b_requests WHERE phone = ? AND created_at > datetime('now', '-1 day')").get(data.phone).n;
    if (today >= 3) return res.status(429).json({ error: 'Ta demande a déjà bien été reçue : on te rappelle très vite.' });

    const id = db
      .prepare(`INSERT INTO b2b_requests (company, business_type, contact_name, phone, email, city, space_size, plants_count, light, formula, message, user_id)
                VALUES (@company, @business_type, @contact_name, @phone, @email, @city, @space_size, @plants_count, @light, @formula, @message, @user_id)`)
      .run({ ...data, user_id: req.user?.id ?? null }).lastInsertRowid;

    // Prévenir FIORA par email (si l'envoi d'emails est configuré)
    const to = adminEmails();
    if (mailConfigured() && to.length) {
      const lines = [
        `Établissement : ${data.company} (${B2B_TYPES[data.business_type]})`,
        `Contact : ${data.contact_name} — ${data.phone}${data.email ? ` — ${data.email}` : ''}`,
        `Ville / quartier : ${data.city || '—'}`,
        `Espace : ${data.space_size || '—'} · Plantes souhaitées : ${data.plants_count || '—'} · Lumière : ${data.light || '—'}`,
        `Formule : ${B2B_FORMULAS[data.formula]}`,
        '',
        data.message || '(pas de message)',
      ];
      sendMail({ to: to.join(','), subject: `🏢 Nouvelle demande entreprise : ${data.company}`, text: lines.join('\n'), html: `<pre style="font:14px sans-serif">${lines.join('\n').replace(/</g, '&lt;')}</pre>` })
        .catch((e) => console.warn('Email entreprise non envoyé :', e.message));
    }
    res.status(201).json({ ok: true, id });
  }));

  return r;
}

export function businessAdmin(db) {
  const r = Router();

  // Plantes les plus demandées
  r.get('/plant-requests', (req, res) => {
    const rows = db
      .prepare(`SELECT p.id, p.name, p.emoji, p.in_shop, p.stock_qty, p.image_url, p.wiki_image,
                  COUNT(*) AS total,
                  SUM(rq.created_at > datetime('now', '-30 days')) AS last30,
                  MAX(rq.created_at) AS last_at
                FROM plant_requests rq JOIN plants p ON p.id = rq.plant_id
                GROUP BY p.id ORDER BY last30 DESC, total DESC`)
      .all();
    const occ = db.prepare('SELECT plant_id, occasion, COUNT(*) AS n FROM plant_requests WHERE occasion IS NOT NULL GROUP BY plant_id, occasion').all();
    for (const row of rows) row.occasions = occ.filter((o) => o.plant_id === row.id).sort((a, b) => b.n - a.n).map(({ occasion, n }) => ({ occasion, n }));
    res.json(rows);
  });

  // Remettre le compteur à zéro (ex. après avoir acheté la plante)
  r.delete('/plant-requests/:plantId', (req, res) => {
    db.prepare('DELETE FROM plant_requests WHERE plant_id = ?').run(req.params.plantId);
    res.status(204).end();
  });

  // Demandes entreprises
  r.get('/business-requests', (req, res) => {
    res.json(db.prepare('SELECT * FROM b2b_requests ORDER BY created_at DESC').all());
  });

  r.patch('/business-requests/:id', (req, res) => {
    const cur = db.prepare('SELECT * FROM b2b_requests WHERE id = ?').get(req.params.id);
    if (!cur) return res.status(404).json({ error: 'Demande introuvable' });
    const status = B2B_STATUS.includes(req.body?.status) ? req.body.status : cur.status;
    const note = req.body?.admin_note !== undefined ? clean(req.body.admin_note, 2000) : cur.admin_note;
    const monthly = req.body?.monthly_price !== undefined ? (Number(req.body.monthly_price) >= 0 ? Number(req.body.monthly_price) : null) : cur.monthly_price;
    db.prepare("UPDATE b2b_requests SET status = ?, admin_note = ?, monthly_price = ?, updated_at = datetime('now') WHERE id = ?").run(status, note, monthly, cur.id);
    res.json(db.prepare('SELECT * FROM b2b_requests WHERE id = ?').get(cur.id));
  });

  r.delete('/business-requests/:id', (req, res) => {
    db.prepare('DELETE FROM b2b_requests WHERE id = ?').run(req.params.id);
    res.status(204).end();
  });

  return r;
}
