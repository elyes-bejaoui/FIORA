// =====================================================================
// Calcul des coûts et des prix — une seule source de vérité.
// Coût réel = (prix plante + prix pot + terreau/cailloux + emballage) × (1 + frais %) + main-d'œuvre
// Prix de vente = prix fixé à la main (table compositions) sinon coût réel × coefficient,
// arrondi au dinar supérieur.
// =====================================================================

const SIZES = ['petit', 'moyen', 'grand'];
const round2 = (n) => Math.round(n * 100) / 100;

/** Détail du coût réel d'une composition. */
export function costParts(plant, pot, settings) {
  const p = {
    plant: Number(plant.purchase_price) || 0,
    pot: Number(pot.purchase_price) || 0,
    substrate: settings.substrate_cost || 0,
    packaging: settings.packaging_cost || 0,
  };
  p.overhead = round2((p.plant + p.pot + p.substrate + p.packaging) * ((settings.overhead_pct || 0) / 100));
  p.labor = settings.labor_cost || 0;
  p.total = round2(p.plant + p.pot + p.substrate + p.packaging + p.overhead + p.labor);
  return p;
}

/**
 * Coût réel d'une COUPE MIXTE : plusieurs plantes dans un seul pot.
 * (plantes + pot + terreau + déco en plus + emballage) × (1 + frais %) + main-d'œuvre
 */
export function coupeCost(lines, pot, extra, settings) {
  const plants = lines.reduce((s, l) => s + (Number(l.plant?.purchase_price) || 0) * l.qty, 0);
  const p = {
    plants,
    pot: Number(pot?.purchase_price) || 0,
    substrate: settings.substrate_cost || 0,
    extra: Number(extra) || 0,
    packaging: settings.packaging_cost || 0,
  };
  p.overhead = round2((p.plants + p.pot + p.substrate + p.extra + p.packaging) * ((settings.overhead_pct || 0) / 100));
  p.labor = settings.labor_cost || 0;
  p.total = round2(p.plants + p.pot + p.substrate + p.extra + p.packaging + p.overhead + p.labor);
  return p;
}

export function realCost(plant, pot, settings) {
  return costParts(plant, pot, settings).total;
}

export function suggestedPrice(cost, settings) {
  return Math.ceil(cost * settings.markup);
}

/** Compatibilité de taille entre plante et pot. */
export function fit(plant, pot) {
  const diff = SIZES.indexOf(pot.size) - SIZES.indexOf(plant.size);
  if (diff === 0) return { level: 'parfait', label: 'Taille parfaite' };
  if (diff === 1) return { level: 'ok', label: 'Un peu grand : la plante a de la place pour grandir' };
  if (diff < 0) return { level: 'attention', label: 'Pot trop petit pour cette plante' };
  return { level: 'attention', label: 'Pot trop grand : risque d’excès d’eau au fond' };
}

/** Toutes les combinaisons plante × pot avec coût, prix et bénéfice. */
export function buildCombinations(plants, pots, overrides, settings, photos = []) {
  const map = new Map(overrides.map((o) => [`${o.plant_id}-${o.pot_id}`, o]));
  const photoMap = new Map(photos.map((p) => [`${p.plant_id}-${p.pot_id}`, p.image_url]));
  const out = [];
  for (const plant of plants) {
    for (const pot of pots) {
      const parts = costParts(plant, pot, settings);
      const cost = parts.total;
      const o = map.get(`${plant.id}-${pot.id}`);
      const price = o ? Number(o.sale_price) : suggestedPrice(cost, settings);
      const profit = round2(price - cost);
      out.push({
        plant_id: plant.id,
        pot_id: pot.id,
        plant_name: plant.name,
        pot_name: pot.name,
        gamme: plant.gamme,
        plant_price: plant.purchase_price,
        pot_price: pot.purchase_price,
        cost,
        cost_parts: parts,
        auto_price: suggestedPrice(cost, settings),
        break_even: Math.ceil(cost),
        price,
        is_custom_price: !!o,
        label: o?.label ?? null,
        featured: !!o?.featured,
        profit,
        margin_pct: price > 0 ? Math.round((profit / price) * 100) : 0,
        coef: cost > 0 ? Math.round((price / cost) * 100) / 100 : 0,
        fit: fit(plant, pot),
        image_url: photoMap.get(`${plant.id}-${pot.id}`) ?? null,
      });
    }
  }
  return out;
}

// =====================================================================
// Conseil de composition : quel pot pour quelle plante ?
// Chaque pot reçoit un score + des raisons expliquées au client.
// =====================================================================
export const POT_CATEGORY_LABELS = {
  naturel: 'Terre cuite naturelle (non colorée)',
  unicolore: 'Terre cuite colorée (une couleur)',
  multicolore: 'Pot coloré (plusieurs couleurs)',
};

export function advisePots(plant, pots, combos) {
  const need = plant.water_need || (plant.category === 'succulente' ? 'sec' : 'moyen');
  const scored = pots.map((pot) => {
    let score = 0;
    const reasons = [];
    const warnings = [];
    const f = fit(plant, pot);
    const combo = combos.find((c) => c.plant_id === plant.id && c.pot_id === pot.id);

    // 1. Taille
    if (f.level === 'parfait') { score += 4; reasons.push('Taille parfaite pour ses racines'); }
    else if (f.level === 'ok') { score += 2; reasons.push('Un peu plus grand : de la place pour grandir 1 à 2 ans'); }
    else { score -= 6; warnings.push(f.label); }

    // 2. Drainage
    if (!pot.has_drainage) { score -= 4; warnings.push('Pas de trou de drainage : risque de pourriture des racines'); }

    // 3. Matière / couleur selon les besoins en eau
    if (pot.category === 'naturel') {
      if (need === 'sec') { score += 3; reasons.push('La terre cuite naturelle respire et sèche vite : idéal pour une plante qui craint l’excès d’eau'); }
      else if (need === 'humide') { score -= 1; warnings.push('La terre cuite naturelle sèche vite : il faudra arroser plus souvent'); }
      else { score += 1; reasons.push('Terre cuite naturelle : saine pour les racines, style méditerranéen'); }
    } else {
      if (need === 'humide') { score += 2; reasons.push('Pot peint : il garde mieux l’humidité, parfait pour cette plante qui aime une terre fraîche'); }
      if (need === 'sec') { score -= 1; warnings.push('Pot peint moins poreux : arroser un peu moins'); }
    }

    // 4. Style
    if (pot.category === 'unicolore') {
      if (plant.category === 'fleurie' || plant.gamme === 'saison') { score += 2; reasons.push('Une seule couleur met en valeur les fleurs sans surcharger'); }
      else if (plant.name.toLowerCase().includes('coleus') || plant.name.toLowerCase().includes('croton')) { score += 2; reasons.push('Pot uni pour ne pas concurrencer le feuillage déjà très coloré'); }
      else { score += 1; reasons.push('Couleur unie : élégant et facile à placer dans une déco'); }
    }
    if (pot.category === 'multicolore') {
      if (plant.gamme === 'premium') { score += 2; reasons.push('Pot décoré : version cadeau premium'); }
      if (plant.category === 'interieur' || plant.category === 'succulente') { score += 1; reasons.push('Les motifs font ressortir un feuillage vert simple'); }
      if (plant.category === 'fleurie') { score -= 1; warnings.push('Fleurs vives + motifs : peut faire chargé'); }
    }
    if (pot.category === 'naturel' && (plant.category === 'exterieur' || plant.category === 'aromatique')) {
      score += 1; reasons.push('Robuste au soleil et à la pluie du balcon');
    }

    // 5. Forme du pot
    const pn = plant.name.toLowerCase();
    const upright = /sansevieria|zamioculcas|zz|cactus|dracaena|bambou|yucca|aloe/.test(pn);
    if (pot.shape === 'boule' && (plant.category === 'succulente' || plant.size === 'petit' || /kalanchoe|jade|portulacaria/.test(pn))) { score += 1; reasons.push('Pot boule : parfait pour une plante compacte et ronde'); }
    if (pot.shape === 'cylindre' && upright) { score += 2; reasons.push('Cylindre droit : il accompagne une plante qui pousse vers le haut'); }
    if (pot.shape === 'bol') {
      if (plant.category === 'succulente') { score += 2; reasons.push('Coupe basse : idéale pour une plante grasse aux racines courtes'); }
      else { score -= 2; warnings.push('Coupe peu profonde : réservée aux plantes grasses'); }
    }
    if (pot.shape === 'anses' && (plant.category === 'aromatique' || /pothos|lierre/.test(pn))) { score += 2; reasons.push('Jarre à anses : esprit cuisine méditerranéenne'); }
    if (pot.shape === 'urne' && plant.size === 'grand') { score += 1; reasons.push('Grand pot de Nabeul : assez profond pour une grande plante'); }
    // 6. Associations FIORA (vues en vrai)
    if (pot.best_for && pot.best_for.split('|').some((n) => n && pn.includes(n.trim().toLowerCase()))) {
      score += 4;
      reasons.push('Association FIORA : ce pot va très bien avec cette plante');
    }

    // 7. Coup de cœur FIORA et stock
    if (combo?.featured || combo?.is_custom_price) { score += 2; reasons.push('Composition testée et recommandée par FIORA'); }
    // une vraie photo de cette composition = la plante est réellement dans ce pot chez FIORA
    if (combo?.image_url) { score += 6; reasons.push('Vraie composition FIORA (photo)'); }
    if (pot.stock_qty === 0) { score -= 3; warnings.push('Ce pot est épuisé pour le moment'); }

    return { pot_id: pot.id, score, reasons, warnings };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored;
}
