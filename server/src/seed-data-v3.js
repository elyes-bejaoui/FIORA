// =====================================================================
// Données v3 : saisons de vente (mois) et packs.
// season_months = mois où la plante est la plus belle / se vend le mieux à Tunis.
// =====================================================================
const ALL = '1,2,3,4,5,6,7,8,9,10,11,12';

export const seasons = {
  "Croton 'Gold Dust'": '4,5,6,7,8,9,10',
  Sansevieria: ALL,
  Géranium: '3,4,5,6,9,10',
  'Euphorbia milii (blanche)': ALL,
  'Portulacaria afra (jade nain)': ALL,
  'Jasmin (فل)': '5,6,7,8,9',
  'Aloe vera': ALL,
  Coleus: '4,5,6,7,8,9',
  Hibiscus: '4,5,6,7,8,9',
  Cactus: ALL,
  'Bougainvillier nain': '4,5,6,7,8,9,10',
  Pothos: ALL,
  Kalanchoe: '11,12,1,2,3',
  'Arbre de jade': ALL,
  Rosier: '3,4,5,10,11',
  Lavande: '4,5,6,7',
  Romarin: ALL,
  Basilic: '5,6,7,8',
  'Zamioculcas (ZZ)': ALL,
  Spathiphyllum: ALL,
  Monstera: ALL,
  Echeveria: ALL,
  'Ficus elastica': ALL,
  Gazania: '3,4,5,6,7,8,9,10',
  Lantana: '4,5,6,7,8,9,10',
  Pétunia: '3,4,5,6',
  'Pourpier à grandes fleurs': '5,6,7,8',
  Œillet: '3,4,5,6',
  Gerbera: '3,4,5,6,10,11',
  Chrysanthème: '10,11',
  Cyclamen: '11,12,1,2',
  'Orchidée Phalaenopsis': ALL,
  Anthurium: ALL,
  Bégonia: '4,5,6,7,8,9',
  Gardénia: '5,6,7',
  'Laurier-rose': '5,6,7,8,9',
  Plumbago: '5,6,7,8,9,10',
  'Géranium rosat': '3,4,5,6',
  Menthe: '3,4,5,6,7,8,9,10',
  Agave: ALL,
  Haworthia: ALL,
  Sedum: ALL,
  Yucca: ALL,
  'Oiseau de paradis': '12,1,2,3,4',
  Calathea: ALL,
  Philodendron: ALL,
  'Plante araignée': ALL,
  Lierre: ALL,
  Dieffenbachia: ALL,
  'Palmier Areca': ALL,
  'Fougère de Boston': '3,4,5,6,7,8,9,10',
  'Pervenche de Madagascar': '5,6,7,8,9',
  Hoya: '5,6,7,8',
};

export const packs = [
  {
    name: 'Pack découverte',
    description: '3 plantes faciles pour commencer : aloe vera, cactus et jade nain, déjà rempotés avec cailloux décoratifs.',
    price: 50,
    featured: 1,
    items: [
      ['Aloe vera', 'Terre cuite naturelle', 1],
      ['Cactus', 'Terre cuite naturelle', 1],
      ['Portulacaria afra (jade nain)', 'Petit pot coloré uni', 1],
    ],
  },
];

export const v3Settings = {
  gift_price: '3',       // prix de l'emballage cadeau + carte (DT)
  gift_cost: '0.5',      // ce qu'il te coûte (papier, ruban, carte)
  low_stock: '1',        // alerte quand il reste ce nombre ou moins
  public_url: '',        // adresse du site en ligne (liens de partage, QR codes)
};
