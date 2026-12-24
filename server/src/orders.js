// =====================================================================
// Commandes : calcul des prix (compositions + packs + cadeau),
// packs, et mise à jour automatique du stock.
// =====================================================================
import { getSettings } from './db.js';
import { buildCombinations, realCost, coupeCost } from './pricing.js';

const round2 = (n) => Math.round(n * 100) / 100;

export function extraSettings(db) {
  const get = (k, d) => db.prepare('SELECT value FROM settings WHERE key = ?').get(k)?.value ?? d;
  return {
    gift_price: Number(get('gift_price', 3)),
    gift_cost: Number(get('gift_cost', 0.5)),
    low_stock: Number(get('low_stock', 1)),
    public_url: get('public_url', '') || process.env.PUBLIC_URL || '',
    facebook_url: get('facebook_url', ''),
    instagram_url: get('instagram_url', ''),
    cash_start: Number(get('cash_start', 0)),
  };
}

/** Toutes les données utiles pour calculer prix et coûts. */
export function loadContext(db, { shopOnly = true } = {}) {
  const settings = getSettings(db);
  const where = shopOnly ? 'WHERE in_shop = 1' : '';
  const plants = db.prepare(`SELECT * FROM plants ${where} ORDER BY name`).all();
  const pots = db.prepare(`SELECT * FROM pots ${where} ORDER BY purchase_price`).all();
  const overrides = db.prepare('SELECT * FROM compositions').all();
  const photos = db.prepare('SELECT * FROM composition_photos').all();
  const combos = buildCombinations(plants, pots, overrides, settings, photos);
  return { settings, plants, pots, combos };
}

/** Packs avec leur contenu, coût réel, bénéfice et disponibilité. */
export function listPacks(db, ctx, { activeOnly = true } = {}) {
  const allPlants = new Map(db.prepare('SELECT * FROM plants').all().map((p) => [p.id, p]));
  const allPots = new Map(db.prepare('SELECT * FROM pots').all().map((p) => [p.id, p]));
  const packs = db.prepare(`SELECT * FROM packs ${activeOnly ? 'WHERE active = 1' : ''} ORDER BY featured DESC, price`).all();
  const items = db.prepare('SELECT * FROM pack_items WHERE pack_id = ?');
  return packs.map((pk) => {
    // Coupe mixte : toutes les plantes dans le même pot (pk.pot_id)
    const shared = pk.pot_id ? allPots.get(pk.pot_id) : null;
    const lines = items.all(pk.id).map((it) => {
      const plant = allPlants.get(it.plant_id);
      const pot = shared || allPots.get(it.pot_id);
      const cost = shared ? round2(Number(plant?.purchase_price) || 0) : plant && pot ? realCost(plant, pot, ctx.settings) : 0;
      return {
        plant_id: it.plant_id, pot_id: shared ? shared.id : it.pot_id, qty: it.qty,
        plant_name: plant?.name, pot_name: pot?.name, cost,
        plant_emoji: plant?.emoji, plant_image: plant?.image_url || plant?.wiki_image || null,
        in_stock: plant ? plant.stock_qty >= it.qty && (shared ? !!plant.in_shop : pot?.stock_qty == null || pot.stock_qty >= it.qty) : false,
      };
    });
    if (shared) {
      const parts = coupeCost(lines.map((l) => ({ plant: allPlants.get(l.plant_id), qty: l.qty })), shared, pk.extra_cost, ctx.settings);
      const { id, name, shape, color, accent, pattern, size, material, diameter_cm, category, has_drainage } = shared;
      return {
        ...pk,
        is_coupe: true,
        pot: { id, name, shape, color, accent, pattern, size, material, diameter_cm, category, has_drainage },
        items: lines,
        cost: parts.total,
        cost_parts: parts,
        profit: round2(pk.price - parts.total),
        separate_price: 0,
        available: pk.stock_qty != null ? pk.stock_qty > 0 : lines.length > 0 && lines.every((l) => l.in_stock) && (shared.stock_qty == null || shared.stock_qty >= 1),
      };
    }
    const cost = round2(lines.reduce((s, l) => s + l.cost * l.qty, 0));
    const separate = lines.reduce((s, l) => {
      const c = ctx.combos.find((x) => x.plant_id === l.plant_id && x.pot_id === l.pot_id);
      return s + (c ? c.price : 0) * l.qty;
    }, 0);
    return {
      ...pk,
      items: lines,
      cost,
      profit: round2(pk.price - cost),
      separate_price: separate, // prix si acheté séparément
      available: pk.stock_qty != null ? pk.stock_qty > 0 : lines.length > 0 && lines.every((l) => l.in_stock),
    };
  });
}

/**
 * Calcule une commande à partir de ce que le client envoie.
 * items : [{ plant_id, pot_id, qty }] ou [{ pack_id, qty }]
 */
export function priceOrder(db, items, { gift_wrap = false } = {}) {
  const ctx = loadContext(db);
  const extra = extraSettings(db);
  const packs = listPacks(db, ctx);
  const lines = [];
  const needPlants = new Map();
  const needPots = new Map();
  const needReady = new Map(); // créations déjà montées : elles ont leur propre stock
  const needPot = (id, q) => needPots.set(id, (needPots.get(id) || 0) + q);

  for (const it of items) {
    const qty = Math.max(1, Math.min(20, Math.floor(Number(it.qty)) || 1));
    if (it.pack_id) {
      const pk = packs.find((p) => p.id === Number(it.pack_id));
      if (!pk) throw new Error('Pack indisponible');
      const ready = pk.stock_qty != null;
      const contents = ready ? [] : pk.is_coupe
        ? [...pk.items.map(({ plant_id, qty: q }) => ({ plant_id, qty: q })), { pot_id: pk.pot.id, qty: 1 }] // un seul pot pour toute la coupe
        : pk.items.map(({ plant_id, pot_id, qty: q }) => ({ plant_id, pot_id, qty: q }));
      const desc = pk.items.map((l) => `${l.qty}× ${l.plant_name}`).join(', ');
      lines.push({ type: 'pack', pack_id: pk.id, plant: pk.name, pot: pk.is_coupe ? `${pk.pot.name} : ${desc}` : desc, price: pk.price, cost: pk.cost, qty, contents, ready });
      if (ready) {
        needReady.set(pk, (needReady.get(pk) || 0) + qty);
        continue;
      }
      for (const l of pk.items) needPlants.set(l.plant_id, (needPlants.get(l.plant_id) || 0) + l.qty * qty);
      for (const c of contents) if (c.pot_id) needPot(c.pot_id, c.qty * qty);
    } else {
      const c = ctx.combos.find((x) => x.plant_id === Number(it.plant_id) && x.pot_id === Number(it.pot_id));
      if (!c) throw new Error('Combinaison indisponible');
      lines.push({ type: 'compo', plant_id: c.plant_id, pot_id: c.pot_id, plant: c.plant_name, pot: c.pot_name, price: c.price, cost: c.cost, qty });
      needPlants.set(c.plant_id, (needPlants.get(c.plant_id) || 0) + qty);
      needPot(c.pot_id, qty);
    }
  }

  for (const [pk, need] of needReady) {
    if (pk.stock_qty < need) throw new Error(`Stock insuffisant pour « ${pk.name} » (reste ${pk.stock_qty})`);
  }

  // Vérifie le stock des plantes
  for (const [id, need] of needPlants) {
    const p = ctx.plants.find((x) => x.id === id);
    if (!p || p.stock_qty < need) throw new Error(`Stock insuffisant pour « ${p?.name ?? 'une plante'} » (reste ${p?.stock_qty ?? 0})`);
  }

  // Pots : stock vide = sur commande, donc jamais bloqué
  for (const [id, need] of needPots) {
    const p = db.prepare('SELECT name, stock_qty FROM pots WHERE id = ?').get(id);
    if (p?.stock_qty != null && p.stock_qty < need) throw new Error(`Stock insuffisant pour « ${p.name} » (reste ${p.stock_qty})`);
  }

  let total = lines.reduce((s, l) => s + l.price * l.qty, 0);
  let cost = lines.reduce((s, l) => s + l.cost * l.qty, 0);
  if (gift_wrap) {
    total += extra.gift_price;
    cost += extra.gift_cost;
  }
  return { lines, total: round2(total), cost_total: round2(cost) };
}

/** Lignes d'une commande sans le coût d'achat (confidentiel). */
export const publicLines = (lines) => lines.map(({ cost, ...l }) => l);

/** Commande telle que le client peut la voir : seuls ces champs sortent du serveur. */
export function publicOrder(o) {
  const { id, customer_name, phone, city, note, total, status, created_at, gift_wrap, gift_message, delivery_date, payment_method, payment_status, payment_ref, channel } = o;
  return {
    id, customer_name, phone, city, note, total, status, created_at, gift_wrap, gift_message, delivery_date, payment_method, payment_status, payment_ref, channel,
    items: publicLines(JSON.parse(o.items)),
  };
}

/** Plantes et pots consommés par une commande. */
function consumption(order) {
  const plants = new Map();
  const pots = new Map();
  const add = (m, id, q) => m.set(id, (m.get(id) || 0) + q);
  for (const l of JSON.parse(order.items)) {
    const parts = l.type === 'pack' ? (l.contents || []).map((c) => ({ ...c, qty: c.qty * l.qty })) : [{ plant_id: l.plant_id, pot_id: l.pot_id, qty: l.qty }];
    for (const p of parts) {
      if (p.plant_id) add(plants, p.plant_id, p.qty);
      if (p.pot_id) add(pots, p.pot_id, p.qty);
    }
  }
  return { plants, pots };
}

/**
 * Stock automatique : retire les plantes et pots quand la commande est confirmée ou livrée,
 * les remet si elle est annulée ou repasse en « nouvelle ».
 */
export function syncStock(db, orderId) {
  const o = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
  if (!o) return;
  const shouldApply = ['confirmée', 'en_preparation', 'prete', 'livrée'].includes(o.status);
  if (shouldApply === !!o.stock_applied) return;
  const sign = shouldApply ? -1 : 1;
  const { plants, pots } = consumption(o);
  db.transaction(() => {
    const up = db.prepare('UPDATE plants SET stock_qty = MAX(0, stock_qty + ?) WHERE id = ?');
    for (const [id, q] of plants) up.run(sign * q, id);
    // Les pots « sur commande » (stock vide) ne sont pas comptés
    const upPot = db.prepare('UPDATE pots SET stock_qty = MAX(0, stock_qty + ?) WHERE id = ? AND stock_qty IS NOT NULL');
    for (const [id, q] of pots) upPot.run(sign * q, id);
    const upReady = db.prepare('UPDATE packs SET stock_qty = MAX(0, stock_qty + ?) WHERE id = ? AND stock_qty IS NOT NULL');
    for (const l of JSON.parse(o.items)) if (l.ready) upReady.run(sign * l.qty, l.pack_id);
    db.prepare('UPDATE orders SET stock_applied = ? WHERE id = ?').run(shouldApply ? 1 : 0, o.id);
  })();
}

/** Plantes et pots en stock faible (alerte). */
export function lowStock(db) {
  const { low_stock } = extraSettings(db);
  const plants = db.prepare('SELECT id, name, emoji, stock_qty FROM plants WHERE in_shop = 1 AND stock_qty <= ? ORDER BY stock_qty, name').all(low_stock);
  const pots = db.prepare('SELECT id, name, stock_qty FROM pots WHERE in_shop = 1 AND stock_qty IS NOT NULL AND stock_qty <= ? ORDER BY stock_qty').all(low_stock);
  return { threshold: low_stock, plants, pots };
}
