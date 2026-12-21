// =====================================================================
// Textes des publications Facebook / Instagram (français et arabe).
// =====================================================================

export const TONES = {
  nouveaute: { fr: '🆕 Nouvelle composition chez FIORA !', ar: '🆕 تركيبة جديدة عند FIORA!', label: 'Nouveauté', headline: 'Nouveauté' },
  cadeau: { fr: '🎁 Une idée cadeau qui fait toujours plaisir !', ar: '🎁 فكرة هدية دائماً تفرّح!', label: 'Idée cadeau', headline: 'Idée cadeau' },
  saison: { fr: '🌸 La plante de la saison est arrivée !', ar: '🌸 نبتة الموسم وصلت!', label: 'De saison', headline: 'De saison' },
  promo: { fr: '🔥 Offre spéciale cette semaine !', ar: '🔥 عرض خاص هذا الأسبوع!', label: 'Promo', headline: 'Offre spéciale' },
  derniere: { fr: '⚡ Dernière pièce disponible !', ar: '⚡ آخر قطعة متوفرة!', label: 'Dernière pièce', headline: 'Dernière pièce' },
};

const DIFF_FR = { 1: 'facile', 2: 'moyen', 3: 'délicat' };
const DIFF_AR = { 1: 'سهلة العناية', 2: 'عناية متوسطة', 3: 'تحتاج عناية خاصة' };
const WATER_AR = { sec: '💧 سقي قليل', moyen: '💧 سقي معتدل', humide: '💧 تحب السقي المنتظم والرطوبة' };
const LIGHT_AR = {
  interieur: '☀️ ضوء قوي غير مباشر داخل المنزل',
  succulente: '☀️ تحب الشمس',
  fleurie: '☀️ تحب الشمس والضوء القوي',
  exterieur: '☀️ مكانها في البلكون أو الحديقة',
  aromatique: '☀️ تحب الشمس',
};
const POT_AR = { naturel: 'أصيص فخار طبيعي', unicolore: 'أصيص فخار ملوّن', multicolore: 'أصيص مزخرف بالألوان' };

const first = (txt) => (txt || '').split(/(?<=[.!?])\s/)[0].replace(/\.$/, '');
const tagify = (s) =>
  '#' + (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\(.*?\)/g, '').replace(/[^A-Za-z0-9]/g, '');

export function hashtags({ plant, tone, lang }) {
  const tags = ['#FIORA', '#GreenCarthage', '#plantes', '#Tunisie', '#Carthage', '#LaMarsa', '#Tunis', '#decoration'];
  if (plant) {
    const cat = {
      succulente: ['#succulentes', '#plantesgrasses'],
      fleurie: ['#fleurs', '#balcon'],
      interieur: ['#plantesdinterieur', '#plantesvertes'],
      exterieur: ['#jardin', '#balcon'],
      aromatique: ['#aromatiques', '#jardin'],
    }[plant.category] || [];
    tags.push(...cat, tagify(plant.name));
  }
  if (tone === 'cadeau') tags.push('#cadeau', '#ideecadeau');
  if (lang !== 'fr') tags.push('#نباتات', '#تونس', '#قرطاج', '#ديكور');
  return [...new Set(tags.filter((t) => t.length > 2))].join(' ');
}

function petFr(p) {
  if (p.toxicity_level === 'aucune') return '🐾 Sans danger pour les animaux';
  if (p.toxicity_level === 'toxique') return '⚠️ À garder hors de portée des enfants et des animaux';
  return null;
}
function petAr(p) {
  if (p.toxicity_level === 'aucune') return '🐾 آمنة للحيوانات الأليفة';
  if (p.toxicity_level === 'toxique') return '⚠️ تُحفظ بعيداً عن الأطفال والحيوانات';
  return null;
}

function compoFr({ plant, pot, price, tone, link, showPrice }) {
  return [
    TONES[tone].fr,
    '',
    `🌿 ${plant.name} en pot « ${pot.name} »`,
    plant.description || null,
    '',
    '✨ Rempotée avec un terreau de qualité et une finition décorative (cailloux, pierres de mer), prête à poser ou à offrir.',
    '',
    `🪴 Entretien ${DIFF_FR[plant.difficulty] || 'facile'}`,
    plant.light ? `☀️ ${first(plant.light)}` : null,
    plant.water_summer ? `💧 ${first(plant.water_summer)}` : null,
    petFr(plant),
    '📖 Fiche d’entretien offerte avec chaque plante',
    '',
    showPrice ? `💰 Prix : ${price} DT` : null,
    '📍 Carthage · Grand Tunis',
    '📩 Commande en message privé',
    link ? `🔗 ${link}` : null,
  ].filter((l) => l !== null).join('\n');
}

function compoAr({ plant, pot, price, tone, link, showPrice }) {
  return [
    TONES[tone].ar,
    '',
    `🌿 ${plant.arabic_name || plant.name} في ${POT_AR[pot.category] || 'أصيص فخار'}`,
    '✨ مزروعة في تربة جيدة ومزيّنة بالحصى وحجارة البحر، جاهزة للتزيين أو كهدية.',
    '',
    `🪴 ${DIFF_AR[plant.difficulty] || DIFF_AR[1]}`,
    LIGHT_AR[plant.category] || null,
    WATER_AR[plant.water_need] || null,
    petAr(plant),
    '📖 بطاقة العناية مجانية مع كل نبتة',
    '',
    showPrice ? `💰 السعر: ${price} د.ت` : null,
    '📍 قرطاج · تونس الكبرى',
    '📩 للطلب راسلونا في الخاص',
    link ? `🔗 ${link}` : null,
  ].filter((l) => l !== null).join('\n');
}

function packFr({ pack, tone, link, showPrice }) {
  return [
    TONES[tone].fr,
    '',
    `🎁 ${pack.name}`,
    pack.description || null,
    '',
    ...pack.items.map((i) => `• ${i.qty > 1 ? `${i.qty} × ` : ''}${i.plant_name} — ${i.pot_name}`),
    '',
    showPrice ? `💰 ${pack.price} DT au lieu de ${pack.separate_price} DT` : null,
    '🎀 Emballage cadeau et petite carte sur demande',
    '📍 Carthage · Grand Tunis',
    '📩 Commande en message privé',
    link ? `🔗 ${link}` : null,
  ].filter((l) => l !== null).join('\n');
}

function packAr({ pack, tone, link, showPrice, plants }) {
  return [
    TONES[tone].ar,
    '',
    `🎁 ${pack.name}`,
    ...pack.items.map((i) => {
      const p = plants.find((x) => x.id === i.plant_id);
      return `• ${i.qty > 1 ? `${i.qty} × ` : ''}${p?.arabic_name || i.plant_name}`;
    }),
    '',
    showPrice ? `💰 ${pack.price} د.ت بدلاً من ${pack.separate_price} د.ت` : null,
    '🎀 تغليف هدية وبطاقة حسب الطلب',
    '📍 قرطاج · تونس الكبرى',
    '📩 للطلب راسلونا في الخاص',
    link ? `🔗 ${link}` : null,
  ].filter((l) => l !== null).join('\n');
}

/** Texte complet de la publication. lang : fr | ar | both */
export function buildCaption(o) {
  const fr = o.pack ? packFr(o) : compoFr(o);
  const ar = o.pack ? packAr(o) : compoAr(o);
  const tags = hashtags({ plant: o.plant, tone: o.tone, lang: o.lang });
  if (o.lang === 'fr') return `${fr}\n\n${tags}`;
  if (o.lang === 'ar') return `${ar}\n\n${tags}`;
  return `${fr}\n\n———\n\n${ar}\n\n${tags}`;
}
