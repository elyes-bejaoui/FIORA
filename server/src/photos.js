// =====================================================================
// Photos réelles automatiques depuis Wikipédia / Wikimedia Commons.
// Utilisées seulement quand tu n'as pas encore envoyé ta propre photo.
// =====================================================================

const UA = 'FIORA-plant-shop/1.0 (Green Carthage by Elyes; local app)';

async function lookup(lang, title) {
  const url =
    `https://${lang}.wikipedia.org/w/api.php?action=query&format=json&redirects=1&origin=*` +
    `&prop=pageimages|info&inprop=url&piprop=thumbnail&pithumbsize=500&titles=${encodeURIComponent(title)}`;
  const data = await getJson(url);
  const page = Object.values(data?.query?.pages || {})[0];
  if (!page || page.missing !== undefined || !page.thumbnail?.source) return null;
  return { image: page.thumbnail.source, page: page.fullurl };
}

const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));

/** GET JSON ; si Wikipédia répond « trop de demandes » (429), on attend puis on réessaie. */
async function getJson(url, tries = 3) {
  for (let i = 0; i < tries; i++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA, 'Api-User-Agent': UA }, signal: AbortSignal.timeout(15000) });
    if (res.status === 429 || res.status >= 500) {
      await wait(4000 * (i + 1));
      continue;
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }
  throw new Error('Wikipédia occupé');
}

/** Second choix : première photo trouvée sur Wikimedia Commons pour ce nom. */
async function commons(name) {
  const url =
    'https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=1' +
    `&gsrsearch=${encodeURIComponent(name + ' filetype:bitmap')}&prop=imageinfo&iiprop=url&iiurlwidth=500`;
  const data = await getJson(url);
  const page = Object.values(data?.query?.pages || {})[0];
  const info = page?.imageinfo?.[0];
  if (!info?.thumburl) return null;
  return { image: info.thumburl, page: info.descriptionurl };
}

/** Cherche une photo pour une plante : titre Wikipédia, puis nom latin, en anglais puis en français. */
export async function findPhoto(plant) {
  const titles = [plant.wiki_title, plant.latin_name].filter(Boolean);
  for (const t of titles) {
    for (const lang of ['en', 'fr']) {
      try {
        const r = await lookup(lang, t);
        if (r) return r;
      } catch {
        /* réseau indisponible : on essaie la suite */
      }
    }
  }
  for (const t of titles) {
    try {
      const r = await commons(t);
      if (r) return r;
    } catch {
      /* on essaie la suite */
    }
  }
  return null;
}

/**
 * Remplit wiki_image pour les plantes qui n'en ont pas.
 * force = true : recherche à nouveau pour toutes les plantes.
 */
export async function refreshPhotos(db, { force = false } = {}) {
  const plants = db
    .prepare(`SELECT id, name, latin_name, wiki_title FROM plants ${force ? '' : "WHERE wiki_image IS NULL OR wiki_image = ''"}`)
    .all();
  const upd = db.prepare('UPDATE plants SET wiki_image = ?, wiki_page = ? WHERE id = ?');
  let found = 0;
  const missing = [];
  for (const p of plants) {
    const r = await findPhoto(p);
    if (r) {
      upd.run(r.image, r.page, p.id);
      found++;
    } else missing.push(p.name);
    await wait(400); // rester poli avec Wikipédia
  }
  // les variétés sans photo prennent celle de leur plante de base (ex. Rosier blanc → Rosier)
  db.prepare(`UPDATE plants SET wiki_image = (SELECT b.wiki_image FROM plants b WHERE b.id = plants.variant_of),
                                wiki_page = (SELECT b.wiki_page FROM plants b WHERE b.id = plants.variant_of)
              WHERE variant_of IS NOT NULL AND (wiki_image IS NULL OR wiki_image = '')`).run();
  return { checked: plants.length, found, missing };
}
