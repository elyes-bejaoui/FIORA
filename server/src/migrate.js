// =====================================================================
// Mises à jour automatiques d'une base existante (sans perdre tes données).
// =====================================================================
import { randomBytes } from 'node:crypto';
import { PLANT_COLS, POT_COLS } from './seed.js';
import { syncStock } from './orders.js';
import { v15Plant, v15Pot, v15Purchase } from './seed-data-v15.js';
import { plantExtras, potCategories, newPlants } from './seed-data-v2.js';
import { seasons, packs, v3Settings } from './seed-data-v3.js';
import { placements } from './seed-data-v4.js';
import { v5Plants } from './seed-data-v5.js';
import { v8Pots, v8ExtraColors, v8BestFor } from './seed-data-v8.js';
import { plantVariants } from './seed-data-v10.js';
import { v13Plants, v13AnnualExisting } from './seed-data-v13.js';
import { v19Plants, v19ExistingTypes, v19PriceFix, v19Pots, v19Coupes } from './seed-data-v19.js';

const COLUMNS = {
  plants: {
    water_need: "TEXT DEFAULT 'moyen'",
    wiki_title: 'TEXT',
    wiki_image: 'TEXT',
    wiki_page: 'TEXT',
    season_months: 'TEXT',
    placement: 'TEXT',
    placement_alt: 'TEXT',
    placement_note: 'TEXT',
    height_buy: 'INTEGER',
    height_adult: 'INTEGER',
    width_adult: 'INTEGER',
    model: 'TEXT',
    variant_name: 'TEXT',
    variant_of: 'INTEGER',
    swatch: 'TEXT',
    flower_color: 'TEXT',
    habit: 'TEXT',
    cycle: 'TEXT',
    succ_type: 'TEXT',
  },
  pots: { category: "TEXT NOT NULL DEFAULT 'naturel'", model: 'TEXT', color_name: 'TEXT', shape: "TEXT NOT NULL DEFAULT 'cone'", best_for: 'TEXT' },
  orders: {
    user_id: 'INTEGER REFERENCES users(id) ON DELETE SET NULL',
    gift_wrap: 'INTEGER NOT NULL DEFAULT 0',
    gift_message: 'TEXT',
    delivery_date: 'TEXT',
    payment_method: "TEXT NOT NULL DEFAULT 'livraison'",
    payment_status: "TEXT NOT NULL DEFAULT 'a_payer'",
    payment_ref: 'TEXT',
    public_key: 'TEXT',
    cost_total: 'REAL',
    stock_applied: 'INTEGER NOT NULL DEFAULT 0',
    channel: "TEXT NOT NULL DEFAULT 'site'",
    email: 'TEXT',
    ready_mail_at: 'TEXT',
  },
  expenses: { unit: 'TEXT' }, // unité de la quantité : kg, sac, pièce…
  packs: { pot_id: 'INTEGER REFERENCES pots(id) ON DELETE SET NULL', extra_cost: 'REAL NOT NULL DEFAULT 0', stock_qty: 'INTEGER' }, // coupes mixtes, créations déjà montées
};

export function migrate(db) {
  // 1) Colonnes manquantes
  for (const [table, cols] of Object.entries(COLUMNS)) {
    const existing = new Set(db.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name));
    for (const [col, def] of Object.entries(cols)) {
      if (!existing.has(col)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${def}`);
    }
  }

  const version = Number(db.prepare("SELECT value FROM settings WHERE key = 'data_version'").get()?.value || 1);
  if (version < 2) migrateV2(db);
  if (version < 3) migrateV3(db);
  if (version < 5) migrateV5(db);
  if (version < 6) migrateV6(db);
  if (version < 7) migrateV7(db);
  if (version < 8) migrateV8(db);
  if (version < 9) migrateV9(db);
  if (version < 10) migrateV10(db);
  if (version < 11) migrateV11(db);
  if (version < 12) migrateV12(db);
  if (version < 13) migrateV13(db);
  if (version < 14) migrateV14(db);
  if (version < 15) migrateV15(db);
  if (version < 16) migrateV16(db);
  if (version < 17) migrateV17(db);
  if (version < 18) migrateV18(db);
  if (version < 19) migrateV19(db);
  if (version < 20) migrateV20(db);

  // Réglages ajoutés après coup (liens réseaux sociaux de la page d'accueil)
  const setting = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
  const FB = 'https://www.facebook.com/profile.php?id=61595878661464'; // page Facebook FIORA
  const IG = 'https://www.instagram.com/fioraa_2026/'; // page Instagram FIORA
  for (const [k, v] of Object.entries({ facebook_url: FB, instagram_url: IG, cash_start: '0' })) setting.run(k, v);
  db.prepare("UPDATE settings SET value = ? WHERE key = 'instagram_url' AND value = ''").run(IG);
  db.prepare("UPDATE settings SET value = ? WHERE key = 'facebook_url' AND value = ''").run(FB);

  // Emplacement conseillé + tailles des plantes connues (seulement si pas encore renseigné)
  const updPlace = db.prepare(`UPDATE plants SET placement = ?, placement_alt = ?, height_buy = ?, height_adult = ?, width_adult = ?,
    placement_note = COALESCE(placement_note, ?) WHERE name = ? AND placement IS NULL`);
  db.transaction(() => {
    for (const [name, [pl, alt, hb, ha, wa, note]] of Object.entries(placements)) updPlace.run(pl, alt, hb, ha, wa, note, name);
  })();
}

// v6 : nouveaux pots ajoutés à la demande (modifiables ensuite dans Coûts → Pots)
const V6_POTS = [
  { name: 'Mini pot terre cuite naturelle', material: 'terre cuite', category: 'naturel', size: 'petit', diameter_cm: 8, purchase_price: 1.5, color: '#c2673f', accent: '#a4532f', pattern: 'none' },
  { name: 'Petit pot une couleur', material: 'terre cuite', category: 'unicolore', size: 'petit', diameter_cm: 10, purchase_price: 2, color: '#5f8f6b', accent: '#4a7556', pattern: 'none' },
  { name: 'Grand pot décoré multicolore', material: 'céramique', category: 'multicolore', size: 'grand', diameter_cm: 26, purchase_price: 20, color: '#c2673f', accent: '#f2c14e', pattern: 'stripes' },
];

// v7 : couleurs au choix pour le « Petit pot une couleur » (comme pour un téléphone ou un vêtement)
const V7_COLORS = [
  ['Vert sauge', '#5f8f6b', '#4a7556'],
  ['Blanc', '#f4f1ea', '#dcd6ca'],
  ['Bleu', '#3f6fa6', '#2f5683'],
  ['Jaune moutarde', '#d9a43a', '#b8862a'],
  ['Rose poudré', '#e3a9a3', '#c98a84'],
];
function migrateV7(db) {
  db.transaction(() => {
    const base = db.prepare("SELECT * FROM pots WHERE name = 'Petit pot une couleur'").get();
    if (base && !base.model) {
      db.prepare("UPDATE pots SET model = 'Petit pot une couleur', color_name = 'Vert sauge' WHERE id = ?").run(base.id);
      const ins = db.prepare(`INSERT INTO pots (name, material, category, size, diameter_cm, purchase_price, color, accent, pattern, has_drainage, in_shop, model, color_name)
                              VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'none', 1, 1, 'Petit pot une couleur', ?)`);
      for (const [cname, color, accent] of V7_COLORS.slice(1)) {
        ins.run(`Petit pot une couleur — ${cname}`, base.material, base.category, base.size, base.diameter_cm, base.purchase_price, color, accent, cname);
      }
    }
    db.prepare("INSERT INTO settings (key, value) VALUES ('data_version', '7') ON CONFLICT(key) DO UPDATE SET value = '7'").run();
  })();
}

// v8 : les vrais pots de FIORA (photos d'Elyes) avec leurs couleurs et leurs plantes idéales
function migrateV8(db) {
  const exists = db.prepare('SELECT 1 FROM pots WHERE name = ?');
  const ins = db.prepare(`INSERT INTO pots (name, material, category, size, diameter_cm, purchase_price, color, accent, pattern, has_drainage, in_shop, model, color_name, shape, best_for)
                          VALUES (@name, @material, @category, @size, @diameter_cm, @purchase_price, @color, @accent, @pattern, 1, 1, @model, @color_name, @shape, @best_for)`);
  let n = 0;
  db.transaction(() => {
    for (const m of v8Pots) {
      for (const [cname, color, accent, pattern] of m.colors) {
        const name = `${m.model} — ${cname}`;
        if (exists.get(name)) continue;
        ins.run({ name, material: m.material, category: m.category, size: m.size, diameter_cm: m.diameter, purchase_price: m.price, color, accent: accent || color, pattern: pattern || m.pattern || 'none', model: m.model, color_name: cname, shape: m.shape, best_for: m.best_for });
        n++;
      }
    }
    // nouvelles couleurs pour le « Petit pot une couleur »
    const base = db.prepare("SELECT * FROM pots WHERE model = 'Petit pot une couleur' ORDER BY id LIMIT 1").get();
    if (base) {
      for (const [cname, color] of v8ExtraColors) {
        const name = `Petit pot une couleur — ${cname}`;
        if (exists.get(name)) continue;
        ins.run({ name, material: base.material, category: base.category, size: base.size, diameter_cm: base.diameter_cm, purchase_price: base.purchase_price, color, accent: color, pattern: 'none', model: 'Petit pot une couleur', color_name: cname, shape: 'cone', best_for: null });
        n++;
      }
    }
    // plantes idéales pour les pots existants
    const upd = db.prepare('UPDATE pots SET best_for = ? WHERE (name = ? OR model = ?) AND best_for IS NULL');
    for (const [name, list] of Object.entries(v8BestFor)) upd.run(list, name, name);
    db.prepare("INSERT INTO settings (key, value) VALUES ('data_version', '8') ON CONFLICT(key) DO UPDATE SET value = '8'").run();
  })();
  if (n) console.log(`🏺 ${n} pots FIORA ajoutés (boules, cylindres, Nabeul, sicilien, jarres…).`);
}

// v9 : la « coupe basse décorée » est le même pot que le grand pot de Nabeul, en d'autres couleurs
function migrateV9(db) {
  db.transaction(() => {
    const nab = db.prepare("SELECT * FROM pots WHERE model = 'Grand pot de Nabeul fleuri' ORDER BY id LIMIT 1").get();
    const coupes = db.prepare("SELECT * FROM pots WHERE model = 'Coupe basse décorée'").all();
    if (nab) {
      const upd = db.prepare(`UPDATE pots SET name = ?, model = ?, color_name = ?, shape = ?, size = ?, diameter_cm = ?, purchase_price = ?,
                              category = ?, material = ?, pattern = 'nabeul', color = ?, accent = ?, best_for = ? WHERE id = ?`);
      for (const c of coupes) {
        const cname = `Bord ${String(c.color_name || 'bleu').toLowerCase()}`;
        upd.run(`${nab.model} — ${cname}`, nab.model, cname, nab.shape, nab.size, nab.diameter_cm, nab.purchase_price, nab.category, nab.material, nab.color, c.color, nab.best_for, c.id);
      }
    }
    db.prepare("INSERT INTO settings (key, value) VALUES ('data_version', '9') ON CONFLICT(key) DO UPDATE SET value = '9'").run();
  })();
}

// v10 : variétés de plantes + « Mini pot coloré » (ancien « Petit pot une couleur »)
function migrateV10(db) {
  let n = 0;
  db.transaction(() => {
    const getBase = db.prepare('SELECT * FROM plants WHERE name = ?');
    const setBase = db.prepare('UPDATE plants SET model = ?, variant_name = ?, swatch = ?, flower_color = COALESCE(flower_color, ?), habit = COALESCE(habit, ?) WHERE id = ?');
    for (const v of plantVariants) {
      const base = getBase.get(v.base);
      if (!base) continue;
      setBase.run(v.model, v.variant, v.swatch, v.flower || null, v.habit || null, base.id);
      for (const [name, variant, swatch, flower, habit] of v.add) {
        if (getBase.get(name)) continue;
        const row = { ...base, name, model: v.model, variant_name: variant, variant_of: base.id, swatch, flower_color: flower || null, habit: habit || null,
          stock_qty: 0, wiki_title: null, wiki_image: null, wiki_page: null, image_url: null };
        const cols = PLANT_COLS.filter((c) => c in row);
        db.prepare(`INSERT INTO plants (${cols.join(',')}) VALUES (${cols.map((c) => '@' + c).join(',')})`).run(Object.fromEntries(cols.map((c) => [c, row[c] ?? null])));
        n++;
      }
    }
    // pots : « Petit pot une couleur » → « Mini pot coloré »
    const pots = db.prepare("SELECT id, name, color_name FROM pots WHERE model = 'Petit pot une couleur'").all();
    for (const p of pots) db.prepare("UPDATE pots SET model = 'Mini pot coloré', name = ? WHERE id = ?").run(`Mini pot coloré — ${p.color_name || 'Couleur'}`, p.id);
    db.prepare("INSERT INTO settings (key, value) VALUES ('data_version', '10') ON CONFLICT(key) DO UPDATE SET value = '10'").run();
  })();
  if (n) console.log(`🌸 ${n} variétés de plantes ajoutées (couleurs, retombantes, grimpantes).`);
}

// v11 : vraie photo du croton Gold Dust (photo d'Elyes, croton dans le pot blanc boule)
// + retrait d'une photo de coleus enregistrée par erreur sur « Croton + Grand pot décoré ».
const CROTON_PHOTO = '/images/plants/croton-gold-dust.jpg';
const WRONG_CROTON_PHOTO = '/uploads/1796157403017-8d0791b4.jpg';
function migrateV11(db) {
  db.transaction(() => {
    const croton = db.prepare("SELECT id FROM plants WHERE name = ?").get("Croton 'Gold Dust'");
    if (croton) {
      db.prepare("UPDATE plants SET image_url = ? WHERE id = ? AND (image_url IS NULL OR image_url = '')").run(CROTON_PHOTO, croton.id);
      db.prepare('DELETE FROM composition_photos WHERE plant_id = ? AND image_url = ?').run(croton.id, WRONG_CROTON_PHOTO);
      const white = db.prepare("SELECT id FROM pots WHERE lower(trim(name)) = 'pot blanc'").get();
      if (white) {
        db.prepare('INSERT OR IGNORE INTO composition_photos (plant_id, pot_id, image_url) VALUES (?,?,?)').run(croton.id, white.id, CROTON_PHOTO);
      }
    }
    db.prepare("INSERT INTO settings (key, value) VALUES ('data_version', '11') ON CONFLICT(key) DO UPDATE SET value = '11'").run();
  })();
}

// v12 : le croton Gold Dust d'Elyes est dans le « pot blanc » → on retire partout
// la composition « Croton + Grand pot décoré » et le pot blanc devient son pot conseillé.
function migrateV12(db) {
  db.transaction(() => {
    const croton = db.prepare('SELECT id FROM plants WHERE name = ?').get("Croton 'Gold Dust'");
    if (croton) {
      for (const pot of db.prepare("SELECT id FROM pots WHERE name = 'Grand pot décoré'").all()) {
        db.prepare('DELETE FROM compositions WHERE plant_id = ? AND pot_id = ?').run(croton.id, pot.id);
        db.prepare('DELETE FROM composition_photos WHERE plant_id = ? AND pot_id = ?').run(croton.id, pot.id);
      }
      const white = db.prepare("SELECT id, best_for FROM pots WHERE lower(trim(name)) = 'pot blanc'").get();
      if (white) {
        const list = (white.best_for || '').split('|').filter(Boolean);
        if (!list.some((n) => /croton/i.test(n))) db.prepare('UPDATE pots SET best_for = ? WHERE id = ?').run([...list, 'Croton'].join('|'), white.id);
        // garde la composition croton + pot blanc en coup de cœur
        db.prepare('UPDATE compositions SET featured = 1 WHERE plant_id = ? AND pot_id = ?').run(croton.id, white.id);
      }
    }
    db.prepare("INSERT INTO settings (key, value) VALUES ('data_version', '12') ON CONFLICT(key) DO UPDATE SET value = '12'").run();
  })();
}

// v13 : fleurs annuelles (non vivaces) dans le dictionnaire
function migrateV13(db) {
  const exists = db.prepare('SELECT 1 FROM plants WHERE name = ?');
  const ins = db.prepare(`INSERT INTO plants (${PLANT_COLS.join(',')}) VALUES (${PLANT_COLS.map((c) => '@' + c).join(',')})`);
  let n = 0;
  db.transaction(() => {
    for (const p of v13Plants) {
      if (exists.get(p.name)) continue;
      ins.run(Object.fromEntries(PLANT_COLS.map((c) => [c, p[c] ?? null])));
      n++;
    }
    const mark = db.prepare("UPDATE plants SET cycle = 'annuelle' WHERE (name = ? OR variant_of IN (SELECT id FROM plants WHERE name = ?)) AND cycle IS NULL");
    for (const name of v13AnnualExisting) mark.run(name, name);
    db.prepare("INSERT INTO settings (key, value) VALUES ('data_version', '13') ON CONFLICT(key) DO UPDATE SET value = '13'").run();
  })();
  if (n) console.log(`🌼 Dictionnaire : ${n} fleurs annuelles ajoutées (zinnia, cosmos, souci, pensée…).`);
}

// v15 : achat du 7/12/2026 — Cordyline 'Red Edge' + pot ventru vert d'eau + leur composition
function migrateV15(db) {
  db.transaction(() => {
    const { date, plantPrice, potPrice, compoPrice, compoPhoto } = v15Purchase;
    let plant = db.prepare('SELECT id FROM plants WHERE name = ?').get(v15Plant.name);
    if (!plant) {
      const id = db.prepare(`INSERT INTO plants (${PLANT_COLS.join(',')}) VALUES (${PLANT_COLS.map((c) => '@' + c).join(',')})`)
        .run(Object.fromEntries(PLANT_COLS.map((c) => [c, v15Plant[c] ?? null]))).lastInsertRowid;
      db.prepare('UPDATE plants SET wiki_page = ? WHERE id = ?').run('https://fr.wikipedia.org/wiki/Cordyline_fruticosa', id);
      plant = { id };
    }
    let pot = db.prepare('SELECT id FROM pots WHERE name = ?').get(v15Pot.name);
    if (!pot) {
      const id = db.prepare(`INSERT INTO pots (${POT_COLS.join(',')}) VALUES (${POT_COLS.map((c) => '@' + c).join(',')})`)
        .run(Object.fromEntries(POT_COLS.map((c) => [c, v15Pot[c] ?? null]))).lastInsertRowid;
      pot = { id };
    }
    // L'achat dans la caisse (+1 en stock pour la plante et le pot)
    const addExp = db.prepare(`INSERT INTO expenses (date, category, supplier, plant_id, pot_id, qty, unit_price, amount, stock_added) VALUES (?,?,?,?,?,1,?,?,1)`);
    if (!db.prepare('SELECT 1 FROM expenses WHERE plant_id = ? AND date = ?').get(plant.id, date)) {
      addExp.run(date, 'plantes', null, plant.id, null, plantPrice, plantPrice);
      db.prepare('UPDATE plants SET stock_qty = stock_qty + 1, in_shop = 1 WHERE id = ?').run(plant.id);
    }
    if (!db.prepare('SELECT 1 FROM expenses WHERE pot_id = ? AND date = ?').get(pot.id, date)) {
      addExp.run(date, 'pots', null, null, pot.id, potPrice, potPrice);
      db.prepare('UPDATE pots SET stock_qty = COALESCE(stock_qty, 0) + 1 WHERE id = ?').run(pot.id);
    }
    // La composition et sa photo réelle
    db.prepare(`INSERT INTO compositions (plant_id, pot_id, sale_price, label, featured) VALUES (?,?,?,?,1)
      ON CONFLICT(plant_id, pot_id) DO UPDATE SET sale_price = excluded.sale_price`).run(plant.id, pot.id, compoPrice, null);
    db.prepare(`INSERT INTO composition_photos (plant_id, pot_id, image_url) VALUES (?,?,?)
      ON CONFLICT(plant_id, pot_id) DO UPDATE SET image_url = excluded.image_url`).run(plant.id, pot.id, compoPhoto);
    db.prepare("INSERT INTO settings (key, value) VALUES ('data_version', '15') ON CONFLICT(key) DO UPDATE SET value = '15'").run();
  })();
  console.log("🌿 Cordyline 'Red Edge' + pot ventru vert d'eau ajoutés (composition 55 DT).");
}

// v16 : le pot ventru vert d'eau est un GRAND pot ; vente du 7/12/2026 à une cliente :
// Hibiscus rouge dans ce pot + pierres de marbre + terreau = 55 DT
// (coût réel : pot 25 + hibiscus 10 + marbre/terreau 5 = 40 DT → bénéfice 15 DT)
function migrateV16(db) {
  let orderId = null;
  db.transaction(() => {
    const pot = db.prepare("SELECT id, name FROM pots WHERE name = 'Pot ventru martelé — Vert d’eau'").get();
    const plant = db.prepare("SELECT id, name FROM plants WHERE name = 'Hibiscus'").get();
    if (pot) db.prepare("UPDATE pots SET size = 'grand' WHERE id = ?").run(pot.id);
    if (pot && plant) {
      db.prepare(`INSERT INTO compositions (plant_id, pot_id, sale_price, label, featured) VALUES (?,?,55,NULL,0)
        ON CONFLICT(plant_id, pot_id) DO UPDATE SET sale_price = 55`).run(plant.id, pot.id);
      const items = [{ type: 'compo', plant_id: plant.id, pot_id: pot.id, plant: plant.name, pot: pot.name, price: 55, cost: 40, qty: 1 }];
      orderId = db.prepare(`INSERT INTO orders (customer_name, phone, note, items, total, cost_total, status, payment_method, payment_status, public_key, channel, created_at)
        VALUES ('Cliente', '', ?, ?, 55, 40, 'livrée', 'livraison', 'paye', ?, 'direct', '2026-12-07 12:00:00')`)
        .run('Hibiscus dans le grand pot vert d’eau, avec pierres de marbre et terreau (marbre + terreau ≈ 5 DT)', JSON.stringify(items), randomBytes(12).toString('hex'))
        .lastInsertRowid;
    }
    db.prepare("INSERT INTO settings (key, value) VALUES ('data_version', '16') ON CONFLICT(key) DO UPDATE SET value = '16'").run();
  })();
  if (orderId) {
    syncStock(db, orderId); // −1 hibiscus, −1 pot
    console.log('🌺 Vente enregistrée : Hibiscus + grand pot vert d’eau, 55 DT (bénéfice 15 DT).');
  }
}

// v17 : photos réelles des compositions prêtes du 7/12/2026 (pots peints bleu et blanc)
function migrateV17(db) {
  db.transaction(() => {
    const pot = db.prepare("SELECT id FROM pots WHERE name = 'Pot blanc et bleu peint'").get();
    const photos = [
      ['Euphorbia milii (blanche)', '/uploads/fiora-euphorbia-blanche-nabeul.jpg'],
      ['Jasmin (فل)', '/uploads/fiora-jasmin-nabeul.jpg'],
    ];
    if (pot) {
      for (const [name, url] of photos) {
        const plant = db.prepare('SELECT id FROM plants WHERE name = ?').get(name);
        if (!plant) continue;
        db.prepare(`INSERT INTO composition_photos (plant_id, pot_id, image_url) VALUES (?,?,?)
          ON CONFLICT(plant_id, pot_id) DO UPDATE SET image_url = excluded.image_url`).run(plant.id, pot.id, url);
      }
    }
    db.prepare("INSERT INTO settings (key, value) VALUES ('data_version', '17') ON CONFLICT(key) DO UPDATE SET value = '17'").run();
  })();
}

// v18 : photos réelles des plantes (prises par Elyes) — remplacent les photos Wikipédia
function migrateV18(db) {
  const photos = [
    ['Kalanchoe', '/uploads/fiora-kalanchoe.jpg'],
    ['Cactus', '/uploads/fiora-cactus.jpg'],
    ['Coleus (pourpre foncé)', '/uploads/fiora-coleus-pourpre.jpg'],
    ['Hibiscus', '/uploads/fiora-hibiscus-rouge.jpg'],
    ['Jasmin (فل)', '/uploads/fiora-jasmin-nabeul.jpg'],
    ['Euphorbia milii (blanche)', '/uploads/fiora-euphorbia-blanche-nabeul.jpg'],
  ];
  db.transaction(() => {
    const up = db.prepare("UPDATE plants SET image_url = ?, updated_at = datetime('now') WHERE name = ?");
    for (const [name, url] of photos) up.run(url, name);
    db.prepare("INSERT INTO settings (key, value) VALUES ('data_version', '18') ON CONFLICT(key) DO UPDATE SET value = '18'").run();
  })();
  console.log('📷 Photos réelles ajoutées : Kalanchoe, Cactus, Coleus pourpre, Hibiscus, Jasmin, Euphorbia blanche.');
}

// v19 : plantes grasses, cactus et aloès + pots coupe + compositions « coupes mixtes »
function migrateV19(db) {
  const n = { plants: 0, pots: 0, coupes: 0 };
  db.transaction(() => {
    const plantId = (name) => db.prepare('SELECT id FROM plants WHERE name = ?').get(name)?.id;
    const potId = (name) => db.prepare('SELECT id FROM pots WHERE name = ?').get(name)?.id;
    // 1) Nouvelles plantes du dictionnaire (hors boutique, stock 0)
    const ins = db.prepare(`INSERT INTO plants (${PLANT_COLS.join(',')}) VALUES (${PLANT_COLS.map((c) => '@' + c).join(',')})`);
    for (const p of v19Plants) {
      if (plantId(p.name)) continue;
      ins.run(Object.fromEntries(PLANT_COLS.map((c) => [c, p[c] ?? null])));
      n.plants++;
    }
    // 2) Famille des plantes grasses existantes (et de leurs variétés)
    const fam = db.prepare('UPDATE plants SET succ_type = ? WHERE (name = ? OR variant_of IN (SELECT id FROM plants WHERE name = ?)) AND succ_type IS NULL');
    for (const [name, type] of Object.entries(v19ExistingTypes)) fam.run(type, name, name);
    // 3) Prix d'achat estimés quand ils sont encore à 0
    const fix = db.prepare('UPDATE plants SET purchase_price = ? WHERE name = ? AND purchase_price = 0');
    for (const [name, price] of Object.entries(v19PriceFix)) fix.run(price, name);
    // 4) Pots pour coupes
    const insPot = db.prepare(`INSERT INTO pots (${POT_COLS.join(',')}) VALUES (${POT_COLS.map((c) => '@' + c).join(',')})`);
    for (const p of v19Pots) {
      if (potId(p.name)) continue;
      insPot.run(Object.fromEntries(POT_COLS.map((c) => [c, p[c] ?? null])));
      n.pots++;
    }
    // 5) Compositions prêtes (coupes mixtes + lot de mini verres)
    const insPack = db.prepare('INSERT INTO packs (name, description, price, active, featured, pot_id, extra_cost) VALUES (?,?,?,?,?,?,?)');
    const insItem = db.prepare('INSERT INTO pack_items (pack_id, plant_id, pot_id, qty) VALUES (?,?,?,?) ON CONFLICT DO UPDATE SET qty = qty + excluded.qty');
    for (const c of v19Coupes) {
      if (db.prepare('SELECT 1 FROM packs WHERE name = ?').get(c.name)) continue;
      const shared = c.pot ? potId(c.pot) : null;
      const each = c.itemPot ? potId(c.itemPot) : null;
      const items = c.items.map(([name, qty]) => [plantId(name), qty]).filter(([id]) => id);
      if (!items.length || (c.pot && !shared) || (c.itemPot && !each)) continue;
      const id = insPack.run(c.name, c.description, c.price, c.active, c.featured, shared, c.extra_cost || 0).lastInsertRowid;
      for (const [pid, qty] of items) insItem.run(id, pid, shared ?? each, qty);
      n.coupes++;
    }
    db.prepare("INSERT INTO settings (key, value) VALUES ('data_version', '19') ON CONFLICT(key) DO UPDATE SET value = '19'").run();
  })();
  console.log(`🌵 Plantes grasses : ${n.plants} plantes au dictionnaire, ${n.pots} pots coupe, ${n.coupes} compositions (coupes mixtes).`);
}

// v20 : Elyssa, première création faite main (une pièce déjà montée, modifiable dans Coûts → Packs & coupes)
function migrateV20(db) {
  db.transaction(() => {
    const id = (table, name) => db.prepare(`SELECT id FROM ${table} WHERE name = ?`).get(name)?.id;
    const pot = id('pots', 'Coupe émaillée — Blanc');
    const items = [['Echeveria', 2], ['Jade Gollum', 1], ['Haworthia', 1]].map(([name, qty]) => [id('plants', name), qty]).filter(([plant]) => plant);
    if (pot && items.length && !id('packs', 'Elyssa')) {
      const pack = db.prepare('INSERT INTO packs (name, description, price, image_url, active, featured, pot_id, extra_cost, stock_qty) VALUES (?,?,70,?,1,1,?,3,1)').run(
        'Elyssa',
        'Notre première création faite main, alors on lui a donné un nom de chez nous : celui d’Elyssa, la fondatrice de Carthage. Des succulentes, du marbre blanc, des pierres de mer : un petit jardin à poser où tu veux.',
        '/images/packs/elyssa.jpg', pot
      ).lastInsertRowid;
      const ins = db.prepare('INSERT INTO pack_items (pack_id, plant_id, pot_id, qty) VALUES (?,?,?,?)');
      for (const [plant, qty] of items) ins.run(pack, plant, pot, qty);
    }
    db.prepare("INSERT INTO settings (key, value) VALUES ('data_version', '20') ON CONFLICT(key) DO UPDATE SET value = '20'").run();
  })();
}

// v14 : le basilic est cultivé comme annuelle en Tunisie (on le ressème chaque printemps)
function migrateV14(db) {
  db.transaction(() => {
    db.prepare("UPDATE plants SET cycle = 'annuelle' WHERE (name = 'Basilic' OR variant_of IN (SELECT id FROM plants WHERE name = 'Basilic')) AND cycle IS NULL").run();
    db.prepare("INSERT INTO settings (key, value) VALUES ('data_version', '14') ON CONFLICT(key) DO UPDATE SET value = '14'").run();
  })();
}

function migrateV6(db) {
  const exists = db.prepare('SELECT 1 FROM pots WHERE name = ?');
  const ins = db.prepare(`INSERT INTO pots (name, material, category, size, diameter_cm, purchase_price, color, accent, pattern, has_drainage, in_shop)
                          VALUES (@name, @material, @category, @size, @diameter_cm, @purchase_price, @color, @accent, @pattern, 1, 1)`);
  let n = 0;
  db.transaction(() => {
    for (const p of V6_POTS) if (!exists.get(p.name)) { ins.run(p); n++; }
    db.prepare("INSERT INTO settings (key, value) VALUES ('data_version', '6') ON CONFLICT(key) DO UPDATE SET value = '6'").run();
  })();
  if (n) console.log(`🏺 ${n} nouveaux pots ajoutés.`);
}

function migrateV5(db) {
  const exists = db.prepare('SELECT 1 FROM plants WHERE name = ?');
  const ins = db.prepare(`INSERT INTO plants (${PLANT_COLS.join(',')}) VALUES (${PLANT_COLS.map((c) => '@' + c).join(',')})`);
  let n = 0;
  db.transaction(() => {
    for (const p of v5Plants) {
      if (exists.get(p.name)) continue;
      ins.run(Object.fromEntries(PLANT_COLS.map((c) => [c, p[c] ?? null])));
      n++;
    }
    db.prepare("INSERT INTO settings (key, value) VALUES ('data_version', '5') ON CONFLICT(key) DO UPDATE SET value = '5'").run();
  })();
  if (n) console.log(`🔄 Dictionnaire : ${n} nouvelles plantes ajoutées (fougères, plantes d’intérieur, agrumes…).`);
}

function migrateV3(db) {
  db.transaction(() => {
    const upd = db.prepare('UPDATE plants SET season_months = ? WHERE name = ? AND season_months IS NULL');
    for (const [name, months] of Object.entries(seasons)) upd.run(months, name);

    const plantId = db.prepare('SELECT id FROM plants WHERE name = ?');
    const potId = db.prepare('SELECT id FROM pots WHERE name = ?');
    if (!db.prepare('SELECT COUNT(*) AS n FROM packs').get().n) {
      for (const pk of packs) {
        const items = pk.items.map(([pl, po, qty]) => [plantId.get(pl)?.id, potId.get(po)?.id, qty]);
        if (items.some(([a, b]) => !a || !b)) continue; // plantes renommées : on n'ajoute pas ce pack
        const id = db.prepare('INSERT INTO packs (name, description, price, featured) VALUES (?,?,?,?)').run(pk.name, pk.description, pk.price, pk.featured).lastInsertRowid;
        const ins = db.prepare('INSERT INTO pack_items (pack_id, plant_id, pot_id, qty) VALUES (?,?,?,?)');
        for (const [a, b, q] of items) ins.run(id, a, b, q);
      }
    }
    const setting = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
    for (const [k, v] of Object.entries(v3Settings)) setting.run(k, v);
    // Clé de suivi pour les anciennes commandes
    for (const o of db.prepare('SELECT id FROM orders WHERE public_key IS NULL').all()) {
      db.prepare('UPDATE orders SET public_key = ? WHERE id = ?').run(Math.random().toString(36).slice(2, 12), o.id);
    }
    db.prepare("INSERT INTO settings (key, value) VALUES ('data_version', '3') ON CONFLICT(key) DO UPDATE SET value = '3'").run();
  })();
  console.log('🔄 Base mise à jour (v3) : saisons, packs, cadeau, paiement, avis.');
}

function migrateV2(db) {
  const hasPlants = db.prepare('SELECT COUNT(*) AS n FROM plants').get().n > 0;

  db.transaction(() => {
    if (hasPlants) {
      const upd = db.prepare('UPDATE plants SET water_need = ?, wiki_title = COALESCE(wiki_title, ?) WHERE name = ?');
      for (const [name, x] of Object.entries(plantExtras)) upd.run(x.water_need, x.wiki_title, name);

      const exists = db.prepare('SELECT 1 FROM plants WHERE name = ?');
      const cols = PLANT_COLS;
      const ins = db.prepare(`INSERT INTO plants (${cols.join(',')}) VALUES (${cols.map((c) => '@' + c).join(',')})`);
      for (const p of newPlants) {
        if (exists.get(p.name)) continue;
        ins.run(Object.fromEntries(cols.map((c) => [c, p[c] ?? null])));
      }

      const updPot = db.prepare('UPDATE pots SET category = ? WHERE name = ?');
      for (const [name, cat] of Object.entries(potCategories)) updPot.run(cat, name);
    }
    db.prepare("INSERT INTO settings (key, value) VALUES ('data_version', '2') ON CONFLICT(key) DO UPDATE SET value = '2'").run();
  })();
  if (hasPlants) console.log('🔄 Base mise à jour : catégories de pots, nouvelles plantes du dictionnaire, photos.');
}
