import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb, UPLOAD_DIR } from './db.js';
import { seedIfEmpty } from './seed.js';
import publicRoutes from './routes/public.js';
import adminRoutes from './routes/admin.js';
import { migrate } from './migrate.js';
import { businessPublic } from './routes/business.js';
import { authRoutes, loadUser } from './auth.js';
import { refreshPhotos } from './photos.js';
import { loadContext } from './orders.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 4000;

const db = openDb();
if (seedIfEmpty(db)) console.log('🌱 Base de données créée avec ton stock de départ.');
migrate(db);
if (!process.env.ADMIN_EMAILS) {
  console.warn('ℹ️  ADMIN_EMAILS non défini : le premier compte créé devient administrateur.');
}
if (!process.env.GOOGLE_CLIENT_ID) console.warn('ℹ️  GOOGLE_CLIENT_ID non défini : bouton « Continuer avec Google » désactivé.');

// Photos réelles : recherche en arrière-plan des plantes sans photo.
// S'il en manque encore (Wikipédia occupé, pas d'Internet…), on réessaie toutes les 10 min (6 fois max).
let photoTries = 0;
function photoPass() {
  photoTries++;
  refreshPhotos(db)
    .then((r) => {
      if (r.checked) console.log(`📷 Photos Wikipédia : ${r.found}/${r.checked} trouvées.${r.missing.length ? ' Manquantes : ' + r.missing.join(', ') : ''}`);
      if (r.missing.length && photoTries < 6) setTimeout(photoPass, 10 * 60 * 1000).unref();
    })
    .catch(() => {
      console.warn('📷 Photos Wikipédia indisponibles (pas d’Internet ?)');
      if (photoTries < 6) setTimeout(photoPass, 10 * 60 * 1000).unref();
    });
}
photoPass();

const app = express();
app.set('trust proxy', 1);
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(loadUser(db));

app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d' }));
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

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🌿 API FIORA sur http://localhost:${PORT}`);
});
