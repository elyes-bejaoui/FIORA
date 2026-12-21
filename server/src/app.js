// =====================================================================
// API FIORA, appelée par Next.js (src/app/api)
// =====================================================================
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { openDb, readSchema, REMOTE_DB_URL, SRC_DIR } from './db.js';
import { seedIfEmpty } from './seed.js';
import publicRoutes from './routes/public.js';
import adminRoutes from './routes/admin.js';
import { migrate } from './migrate.js';
import { businessPublic } from './routes/business.js';
import { authRoutes, loadUser } from './auth.js';
import { Router, toHandler } from './http.js';

/**
 * Crée les tables, remplit une base vide et applique les mises à jour.
 * Sur Turso (en ligne), chaque requête passe par Internet : on ne le refait que si le code
 * des mises à jour a changé (empreinte gardée dans settings.migrate_hash).
 */
export function prepareDb(db) {
  const files = fs.readdirSync(SRC_DIR).filter((f) => /^(migrate|seed.*)\.js$/.test(f)).sort();
  const hash = crypto.createHash('sha1')
    .update(readSchema())
    .update(files.map((f) => fs.readFileSync(path.join(SRC_DIR, f), 'utf8')).join('\n'))
    .digest('hex');
  if (REMOTE_DB_URL) {
    try {
      if (db.prepare("SELECT value FROM settings WHERE key = 'migrate_hash'").get()?.value === hash) return db;
    } catch {}
  }
  db.exec(readSchema());
  if (seedIfEmpty(db)) console.log('🌱 Base de données créée avec ton stock de départ.');
  migrate(db);
  db.prepare("INSERT INTO settings (key, value) VALUES ('migrate_hash', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(hash);
  return db;
}

/** Base prête à l'emploi : une seule connexion par serveur, ouverte à la première visite. */
export const getDb = () => (globalThis.__fioraDb ??= prepareDb(openDb()));

/** Toutes les routes /api : renvoie une fonction Request → Response. */
export function createApi(db) {
  const r = Router();
  r.use(loadUser(db));
  r.use('/api/auth', authRoutes(db));
  r.use('/api/admin', adminRoutes(db));
  r.use('/api', publicRoutes(db));
  r.use('/api', businessPublic(db));
  r.get('/api/health', (req, res) => res.json({ ok: true }));
  return toHandler(r);
}
