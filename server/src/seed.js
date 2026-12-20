import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { openDb, readSchema, DB_PATH, DEFAULT_SETTINGS, REMOTE_DB_URL } from './db.js';
import * as data from './seed-data.js';
import { plantExtras, potCategories, newPlants } from './seed-data-v2.js';

const PLANT_COLS = [
  'name', 'arabic_name', 'latin_name', 'emoji', 'category', 'size', 'gamme', 'purchase_price',
  'stock_qty', 'in_shop', 'image_url', 'description', 'season_note', 'difficulty', 'light',
  'water_summer', 'water_winter', 'temperature', 'humidity', 'soil', 'fertilizer', 'repotting',
  'propagation', 'toxicity_level', 'toxicity', 'problems', 'tunis_tips', 'water_need', 'wiki_title', 'season_months',
  'placement', 'placement_alt', 'placement_note', 'height_buy', 'height_adult', 'width_adult',
  'model', 'variant_name', 'variant_of', 'swatch', 'flower_color', 'habit', 'cycle', 'succ_type',
];
const POT_COLS = ['name', 'material', 'category', 'size', 'diameter_cm', 'purchase_price', 'stock_qty', 'color', 'accent', 'pattern', 'has_drainage', 'image_url', 'in_shop', 'model', 'color_name', 'shape', 'best_for'];

export { PLANT_COLS, POT_COLS };

/** Remplit la base si elle est vide. Renvoie true si des données ont été ajoutées. */
export function seedIfEmpty(db) {
  const count = db.prepare('SELECT COUNT(*) AS n FROM plants').get().n;
  if (count > 0) return false;

  const insertPlant = db.prepare(
    `INSERT INTO plants (${PLANT_COLS.join(',')}) VALUES (${PLANT_COLS.map((c) => '@' + c).join(',')})`
  );
  const insertPot = db.prepare(
    `INSERT INTO pots (${POT_COLS.join(',')}) VALUES (${POT_COLS.map((c) => '@' + c).join(',')})`
  );
  const insertCompo = db.prepare(
    'INSERT INTO compositions (plant_id, pot_id, sale_price, label, featured) VALUES (?,?,?,?,?)'
  );
  const insertSetting = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');

  db.transaction(() => {
    const plantIds = {};
    for (const p0 of [...data.plants, ...newPlants]) {
      const p = { ...p0, ...(plantExtras[p0.name] || {}) };
      const row = Object.fromEntries(PLANT_COLS.map((c) => [c, p[c] ?? null]));
      row.in_shop = p.in_shop ?? 1;
      row.difficulty = p.difficulty ?? 1;
      row.emoji = p.emoji ?? '🌿';
      row.water_need = p.water_need ?? 'moyen';
      plantIds[p.name] = insertPlant.run(row).lastInsertRowid;
    }
    const potIds = {};
    for (const p of data.pots) {
      const row = Object.fromEntries(POT_COLS.map((c) => [c, p[c] ?? null]));
      row.has_drainage = p.has_drainage ?? 1;
      row.category = potCategories[p.name] ?? 'naturel';
      row.in_shop = p.in_shop ?? 1;
      row.shape = p.shape ?? 'cone';
      potIds[p.name] = insertPot.run(row).lastInsertRowid;
    }
    for (const [plant, pot, price, label, featured] of data.compositions) {
      if (!plantIds[plant] || !potIds[pot]) throw new Error(`Composition inconnue : ${plant} + ${pot}`);
      insertCompo.run(plantIds[plant], potIds[pot], price, label, featured);
    }
    for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) insertSetting.run(k, v);
    insertSetting.run('data_version', '2');
  })();
  return true;
}

// Exécution en ligne de commande : `npm run seed` ou `npm run reset`
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--reset')) {
    if (REMOTE_DB_URL) {
      console.error('⛔ Refusé : TURSO_DATABASE_URL est défini, la base en ligne ne sera pas effacée.');
      process.exit(1);
    }
    for (const f of [DB_PATH, DB_PATH + '-wal', DB_PATH + '-shm']) fs.rmSync(f, { force: true });
    console.log('🗑️  Ancienne base supprimée.');
  }
  const db = openDb();
  db.exec(readSchema());
  const added = seedIfEmpty(db);
  console.log(added ? '🌱 Base FIORA remplie avec les données de départ.' : 'ℹ️  La base contient déjà des données (utilise `npm run reset-db` pour repartir de zéro).');
  db.close();
}
