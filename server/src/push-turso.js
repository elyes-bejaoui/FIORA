// =====================================================================
// Copie ta base locale (server/data/fiora.db) vers ta base Turso en ligne.
// À lancer UNE FOIS avant la mise en ligne :  npm run push-turso
// Il faut TURSO_DATABASE_URL et TURSO_AUTH_TOKEN dans server/.env.
// Par sécurité, refuse d'écraser une base en ligne qui contient déjà des plantes
// (ajoute --force pour la remplacer complètement).
// =====================================================================
import Database from 'libsql';
import fs from 'node:fs';
import { DB_PATH, TEST_DIR } from './db.js';

if (TEST_DIR) {
  console.error('⛔ Refusé : FIORA_DATA_DIR est défini, une base de test ne doit pas partir en ligne.');
  process.exit(1);
}

const url = process.env.TURSO_DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;
if (!url || !authToken) {
  console.error('⛔ Ajoute TURSO_DATABASE_URL et TURSO_AUTH_TOKEN dans server/.env');
  process.exit(1);
}
if (!fs.existsSync(DB_PATH)) {
  console.error(`⛔ Base locale introuvable : ${DB_PATH}`);
  process.exit(1);
}

const local = new Database(DB_PATH);
const remote = new Database(url, { authToken });
const force = process.argv.includes('--force');

const objects = local
  .prepare("SELECT type, name, sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' ORDER BY CASE type WHEN 'table' THEN 0 ELSE 1 END")
  .all();
// Turso vérifie toujours les liens entre tables : une table passe après celles dont elle dépend (users avant orders).
const tables = [];
function add(table) {
  if (tables.includes(table)) return;
  for (const { table: parent } of local.prepare(`PRAGMA foreign_key_list("${table.name}")`).all()) {
    if (parent !== table.name) add(objects.find((o) => o.name === parent));
  }
  tables.push(table);
}
objects.filter((o) => o.type === 'table').forEach(add);

let existing = 0;
try { existing = remote.prepare('SELECT COUNT(*) AS n FROM plants').get().n; } catch {}
if (existing > 0 && !force) {
  console.error(`⛔ La base Turso contient déjà ${existing} plantes. Relance avec --force pour la remplacer (tout sera écrasé).`);
  process.exit(1);
}

remote.exec('PRAGMA foreign_keys = ON');
for (const t of [...tables].reverse()) remote.exec(`DROP TABLE IF EXISTS "${t.name}"`);
for (const o of objects) remote.exec(o.sql);

for (const t of tables) {
  const rows = local.prepare(`SELECT * FROM "${t.name}"`).raw().all();
  if (!rows.length) { console.log(`  ${t.name} : 0`); continue; }
  const cols = local.prepare(`PRAGMA table_info("${t.name}")`).all().map((c) => `"${c.name}"`);
  const one = `(${cols.map(() => '?').join(',')})`;
  for (let i = 0; i < rows.length; i += 40) {
    const chunk = rows.slice(i, i + 40);
    remote.prepare(`INSERT INTO "${t.name}" (${cols.join(',')}) VALUES ${chunk.map(() => one).join(',')}`).run(...chunk.flat());
  }
  console.log(`  ${t.name} : ${rows.length}`);
}
// Force la vérification des mises à jour au premier démarrage en ligne
remote.prepare("DELETE FROM settings WHERE key = 'migrate_hash'").run();
console.log('✅ Base copiée sur Turso.');
