import { getDb } from './app.js';
import { refreshPhotos } from './photos.js';
import { TEST_DIR, IS_VERCEL } from './db.js';

/** Au démarrage sur ton PC : prépare la base, affiche les rappels et cherche les photos manquantes. */
export function startup() {
  if (IS_VERCEL) return;
  const db = getDb();
  if (!process.env.ADMIN_EMAILS) console.warn('ℹ️  ADMIN_EMAILS non défini : le premier compte créé devient administrateur.');
  if (!process.env.GOOGLE_CLIENT_ID) console.warn('ℹ️  GOOGLE_CLIENT_ID non défini : bouton « Continuer avec Google » désactivé.');

  // Photos réelles : recherche en arrière-plan des plantes sans photo.
  // S'il en manque encore (Wikipédia occupé, pas d'Internet…), on réessaie toutes les 10 min (6 fois max).
  let tries = 0;
  const retry = () => { if (tries < 6) setTimeout(photoPass, 10 * 60 * 1000).unref(); };
  function photoPass() {
    tries++;
    refreshPhotos(db)
      .then((r) => {
        if (r.checked) console.log(`📷 Photos Wikipédia : ${r.found}/${r.checked} trouvées.${r.missing.length ? ' Manquantes : ' + r.missing.join(', ') : ''}`);
        if (r.missing.length) retry();
      })
      .catch(() => {
        console.warn('📷 Photos Wikipédia indisponibles (pas d’Internet ?)');
        retry();
      });
  }
  if (!TEST_DIR) photoPass();
}
