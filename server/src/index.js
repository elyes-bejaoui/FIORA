import 'dotenv/config';
import { createApp } from './app.js';
import { refreshPhotos } from './photos.js';
import { TEST_DIR } from './db.js';

const PORT = Number(process.env.PORT) || 4000;
const { app, db } = createApp();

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
if (!TEST_DIR) photoPass();

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🌿 API FIORA sur http://localhost:${PORT}`);
});
