// `npm run seed` (remplit une base vide) ou `npm run reset-db` (efface la base locale et recommence).
import fs from 'node:fs';
import { openDb, readSchema, DB_PATH, REMOTE_DB_URL } from './db.js';
import { seedIfEmpty } from './seed.js';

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
