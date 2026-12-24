import { t, localize, isAr } from './i18n.js';

export const money = (n, currency = 'DT') =>
  `${Number(n || 0).toLocaleString('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} ${currency ? t(currency) : ''}`.trim();

export const CATEGORIES = {
  interieur: { label: 'Intérieur', icon: '🏠' },
  exterieur: { label: 'Balcon / extérieur', icon: '☀️' },
  succulente: { label: 'Plantes grasses', icon: '🌵' },
  fleurie: { label: 'Fleuries', icon: '🌸' },
  aromatique: { label: 'Aromatiques', icon: '🌿' },
};

// Familles de plantes grasses (filtre du dictionnaire)
export const SUCC_TYPES = {
  cactus: { label: 'Cactus', icon: '🌵' },
  aloe: { label: 'Aloès, haworthia, gasteria', icon: '🪴' },
  rosette: { label: 'Rosettes (echeveria, aeonium…)', icon: '🌸' },
  crassula: { label: 'Jade, crassula, kalanchoe', icon: '🍃' },
  retombante: { label: 'Retombantes', icon: '📿' },
  euphorbe: { label: 'Euphorbes (sève irritante)', icon: '⚠️' },
  autre: { label: 'Autres (agave, lithops…)', icon: '🪨' },
};

export const GAMMES = {
  appel: { label: 'Prix d’appel', cls: 'tag-appel' },
  normal: { label: 'Normal', cls: 'tag-normal' },
  premium: { label: 'Premium', cls: 'tag-premium' },
  saison: { label: 'Saison', cls: 'tag-saison' },
};

export const SIZES = { petit: 'Petit', moyen: 'Moyen', grand: 'Grand' };

export const DIFFICULTY = { 1: 'Facile', 2: 'Moyen', 3: 'Délicat' };

export const TOXICITY = {
  aucune: { label: 'Non toxique', cls: 'ok' },
  faible: { label: 'Légèrement toxique', cls: 'warn' },
  toxique: { label: 'Toxique', cls: 'danger' },
};

export function availability(qty) {
  if (qty == null) return { label: t('Sur commande'), cls: 'muted' };
  if (qty <= 0) return { label: t('Épuisé'), cls: 'danger' };
  if (qty === 1) return { label: t('Dernière pièce'), cls: 'warn' };
  return { label: t('En stock ({n})', { n: qty }), cls: 'ok' };
}

export const POT_CATEGORIES = {
  naturel: { label: 'Terre cuite naturelle', long: 'Terre cuite naturelle (non colorée)', icon: '🟤' },
  unicolore: { label: 'Terre cuite unie', long: 'Terre cuite colorée — une seule couleur', icon: '🔵' },
  multicolore: { label: 'Pot multicolore', long: 'Pot coloré — plusieurs couleurs', icon: '🎨' },
};

export const WATER_NEED = {
  sec: { label: 'Peu d’eau', icon: '🌵' },
  moyen: { label: 'Arrosage moyen', icon: '💧' },
  humide: { label: 'Aime l’humidité', icon: '💦' },
};

export const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

export const MONTHS = ['Janv.', 'Févr.', 'Mars', 'Avr.', 'Mai', 'Juin', 'Juil.', 'Août', 'Sept.', 'Oct.', 'Nov.', 'Déc.'];

export const seasonMonths = (p) =>
  (p?.season_months || '').split(',').map(Number).filter((m) => m >= 1 && m <= 12);

/** De saison = la plante a une saison (pas toute l'année) qui inclut ce mois. */
export function inSeason(p, month = new Date().getMonth() + 1) {
  const m = seasonMonths(p);
  return m.length > 0 && m.length < 12 && m.includes(month);
}

/** Adresse publique du site (réglée dans Coûts → Réglages), sinon l'adresse actuelle. */
export const siteUrl = (publicUrl) => (publicUrl || window.location.origin).replace(/\/$/, '');

export const PAYMENT_STATUS = {
  a_payer: { label: 'À payer', cls: 'warn' },
  paye: { label: 'Payé', cls: 'ok' },
  echec: { label: 'Paiement échoué', cls: 'danger' },
};

export const PAYMENT_LABELS = { livraison: 'En main propre', flouci: 'Flouci', konnect: 'Konnect', d17: 'D17' };

/** Libellés des statuts (pas de livraison pour l'instant : « livrée » = remise au client). */
export const STATUS_LABELS = { nouvelle: 'Nouvelle', 'confirmée': 'Confirmée', en_preparation: 'En préparation', prete: 'Prête', 'livrée': 'Vendue / remise', 'annulée': 'Annulée' };

export const CHANNELS = {
  direct: '🤝 En direct / connaissance',
  facebook: '📘 Facebook / Marketplace',
  instagram: '📸 Instagram',
  whatsapp: '💬 WhatsApp',
  site: '🌐 Site FIORA',
  autre: '✨ Autre',
};

// Libellés traduits automatiquement en arabe (voir i18n.js)
[CATEGORIES, GAMMES, SIZES, DIFFICULTY, TOXICITY, POT_CATEGORIES, WATER_NEED, PAYMENT_STATUS, PAYMENT_LABELS, STATUS_LABELS].forEach((o) => localize(o));
MONTHS.forEach((m, i) => Object.defineProperty(MONTHS, i, { get: () => t(m), enumerable: true }));

/** Jour à Tunis (AAAA-MM-JJ), dans `days` jours : bornes du choix de la date de livraison. */
export const tunisDay = (days = 0) => new Date(Date.now() + days * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Tunis' });
/** « samedi 14 février » */
export const fmtDay = (d, locale = isAr() ? 'ar-TN' : 'fr-FR') => new Date(`${d}T12:00`).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' });
