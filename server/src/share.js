import { loadContext } from './orders.js';

/** Titre, texte et photo d'un lien partagé (aperçu Facebook / WhatsApp / Messenger). null si le lien n'existe plus. */
export function shareInfo(db, kind, id, potId) {
  if (kind === 'compo') {
    const ctx = loadContext(db);
    const c = ctx.combos.find((x) => x.plant_id === Number(id) && x.pot_id === Number(potId));
    const plant = ctx.plants.find((p) => p.id === Number(id));
    return c && plant ? {
      title: `${c.plant_name} en pot « ${c.pot_name} » — ${c.price} DT | FIORA`,
      description: plant.description || 'Composition plante + pot prête à poser ou à offrir, par FIORA (Grand Tunis).',
      image: c.image_url || plant.image_url || plant.wiki_image,
    } : null;
  }
  if (kind === 'pack') {
    const pk = db.prepare('SELECT * FROM packs WHERE id = ? AND active = 1').get(Number(id));
    return pk ? { title: `${pk.name} — ${pk.price} DT | FIORA`, description: pk.description || 'Pack de plantes FIORA', image: pk.image_url } : null;
  }
  const p = db.prepare('SELECT * FROM plants WHERE id = ?').get(Number(id));
  return p ? { title: `${p.name} : comment l'entretenir | FIORA`, description: p.description || `Fiche d'entretien ${p.name}`, image: p.image_url || p.wiki_image } : null;
}
