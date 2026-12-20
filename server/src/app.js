// =====================================================================
// Application Express FIORA (utilisée par index.js sur ton PC et par api/index.js sur Vercel)
// =====================================================================
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { openDb, readSchema, UPLOAD_DIR, REMOTE_DB_URL } from './db.js';
import { seedIfEmpty } from './seed.js';
import publicRoutes from './routes/public.js';
import adminRoutes from './routes/admin.js';
import { migrate } from './migrate.js';
import { businessPublic } from './routes/business.js';
import { authRoutes, loadUser } from './auth.js';
import { loadContext } from './orders.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Crée les tables, remplit une base vide et applique les mises à jour.
 * Sur Turso (en ligne), chaque requête passe par Internet : on ne le refait que si le code
 * des mises à jour a changé (empreinte gardée dans settings.migrate_hash).
 */
export function prepareDb(db) {
  const files = fs.readdirSync(__dirname).filter((f) => /^(migrate|seed.*)\.js$/.test(f)).sort();
  const hash = crypto.createHash('sha1')
    .update(readSchema())
    .update(files.map((f) => fs.readFileSync(path.join(__dirname, f), 'utf8')).join('\n'))
    .digest('hex');
  if (REMOTE_DB_URL) {
    try {
      if (db.prepare("SELECT value FROM settings WHERE key = 'migrate_hash'").get()?.value === hash) return;
    } catch {}
  }
  db.exec(readSchema());
  if (seedIfEmpty(db)) console.log('🌱 Base de données créée avec ton stock de départ.');
  migrate(db);
  db.prepare("INSERT INTO settings (key, value) VALUES ('migrate_hash', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(hash);
}

export function createApp(db = openDb()) {
  prepareDb(db);
  const app = express();
  app.set('trust proxy', 1);
  app.use(cors());
  app.use(express.json({ limit: '1mb' }));
  app.use(loadUser(db));

  // Uniquement des images : un ancien fichier d'un autre type n'est jamais servi.
  app.use('/uploads', (req, res, next) => {
    if (!/\.(jpe?g|png|webp|gif)$/i.test(req.path)) return res.status(404).end();
    res.set('X-Content-Type-Options', 'nosniff');
    next();
  }, express.static(UPLOAD_DIR, { maxAge: '7d' }));
  app.use('/api/auth', authRoutes(db));
  app.use('/api/admin', adminRoutes(db));
  app.use('/api', publicRoutes(db));
  app.use('/api', businessPublic(db));
  app.get('/api/health', (req, res) => res.json({ ok: true }));
  app.use('/api', (req, res) => res.status(404).json({ error: 'Route inconnue' }));

  // En production, le serveur sert aussi l'application React compilée.
  const dist = path.resolve(__dirname, '../../client/dist');
  if (fs.existsSync(dist)) {
    const indexFile = path.join(dist, 'index.html');
    const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

    /** Aperçu Facebook / WhatsApp / Messenger (Open Graph) pour les liens partagés. */
    function shareMeta(req) {
      const base = (process.env.PUBLIC_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
      const abs = (u) => (!u ? `${base}/icons/icon-512.png` : /^https?:/.test(u) ? u : base + u);
      let m;
      if ((m = req.path.match(/^\/c\/(\d+)\/(\d+)/))) {
        const ctx = loadContext(db);
        const c = ctx.combos.find((x) => x.plant_id === Number(m[1]) && x.pot_id === Number(m[2]));
        const plant = ctx.plants.find((p) => p.id === Number(m[1]));
        if (c && plant) return {
          title: `${c.plant_name} en pot « ${c.pot_name} » — ${c.price} DT | FIORA`,
          description: plant.description || 'Composition plante + pot prête à poser ou à offrir, par FIORA (Grand Tunis).',
          image: abs(c.image_url || plant.image_url || plant.wiki_image),
        };
      }
      if ((m = req.path.match(/^\/pack\/(\d+)/))) {
        const pk = db.prepare('SELECT * FROM packs WHERE id = ? AND active = 1').get(m[1]);
        if (pk) return { title: `${pk.name} — ${pk.price} DT | FIORA`, description: pk.description || 'Pack de plantes FIORA', image: abs(pk.image_url) };
      }
      if ((m = req.path.match(/^\/dictionnaire\/(\d+)/))) {
        const p = db.prepare('SELECT * FROM plants WHERE id = ?').get(m[1]);
        if (p) return { title: `${p.name} : comment l'entretenir | FIORA`, description: p.description || `Fiche d'entretien ${p.name}`, image: abs(p.image_url || p.wiki_image) };
      }
      return null;
    }

    app.use(express.static(dist, { index: false }));
    app.get(/^(?!\/api|\/uploads).*/, (req, res) => {
      const indexHtml = fs.readFileSync(indexFile, 'utf8');
      const meta = shareMeta(req);
      if (!meta) return res.type('html').send(indexHtml);
      const tags = [
        `<meta property="og:type" content="product" />`,
        `<meta property="og:title" content="${esc(meta.title)}" />`,
        `<meta property="og:description" content="${esc(meta.description)}" />`,
        `<meta property="og:image" content="${esc(meta.image)}" />`,
        `<meta name="twitter:card" content="summary_large_image" />`,
      ].join('\n    ');
      res.type('html').send(indexHtml.replace('</head>', `    ${tags}\n  </head>`).replace(/<title>.*?<\/title>/, `<title>${esc(meta.title)}</title>`));
    });
  } else {
    // En développement (pas de build) : les pages de l'app sont servies par Vite.
    // Un lien vers le port 4000 (ex. email « commande prête ») est renvoyé vers Vite.
    const devUrl = (process.env.CLIENT_DEV_URL || 'http://localhost:5173').replace(/\/$/, '');
    app.get(/^(?!\/api|\/uploads).*/, (req, res) => res.redirect(devUrl + req.originalUrl));
  }

  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  });

  return { app, db };
}
