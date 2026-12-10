// =====================================================================
// v10 : variétés de plantes (couleur des fleurs, type de feuillage, port
// retombant ou grimpant) — au choix comme les couleurs des pots.
// Les nouvelles variétés sont créées avec un stock à 0 : mets ton stock
// dans Coûts → Plantes pour celles que tu as vraiment.
// base : nom exact de la plante existante · variant : nom de sa variété
// add : [nom de la nouvelle plante, variété, pastille, couleur des fleurs, port]
// =====================================================================
export const plantVariants = [
  {
    base: 'Euphorbia milii (blanche)', model: 'Euphorbia milii', variant: 'Blanche', swatch: '#f5f1e8', flower: '#f5f1e8',
    add: [
      ['Euphorbia milii (rouge)', 'Rouge', '#d8262c', '#d8262c'],
      ['Euphorbia milii (jaune)', 'Jaune', '#f2c230', '#f2c230'],
      ['Euphorbia milii (rose)', 'Rose', '#f07aa0', '#f07aa0'],
      ['Euphorbia milii (saumon)', 'Saumon', '#f59a6a', '#f59a6a'],
    ],
  },
  {
    base: "Croton 'Gold Dust'", model: 'Croton', variant: 'Gold Dust (moucheté jaune)', swatch: '#c9b82a',
    add: [
      ["Croton 'Petra'", 'Petra (multicolore)', '#e0622a'],
      ["Croton 'Mammy'", 'Mammy (feuilles frisées rouges)', '#b3263a'],
      ["Croton 'Zanzibar'", 'Zanzibar (feuilles fines)', '#e8a23a'],
    ],
  },
  {
    base: 'Géranium', model: 'Géranium', variant: 'Rouge (droit)', swatch: '#e23b3b', flower: '#e23b3b',
    add: [
      ['Géranium rose', 'Rose (droit)', '#f06b9b', '#f06b9b'],
      ['Géranium blanc', 'Blanc (droit)', '#f7f3ea', '#f7f3ea'],
      ['Géranium-lierre retombant (rose)', 'Rose retombant', '#e8559a', '#e8559a', 'retombant'],
      ['Géranium-lierre retombant (rouge)', 'Rouge retombant', '#c8202a', '#c8202a', 'retombant'],
    ],
  },
  {
    base: 'Bougainvillier nain', model: 'Bougainvillier', variant: 'Fuchsia', swatch: '#d4278a', flower: '#d4278a',
    add: [
      ['Bougainvillier (orange)', 'Orange', '#f08a3a', '#f08a3a'],
      ['Bougainvillier (blanc)', 'Blanc', '#f5f2ea', '#f5f2ea'],
      ['Bougainvillier (rouge)', 'Rouge', '#c8203a', '#c8203a'],
      ['Bougainvillier (violet)', 'Violet', '#8e3fbf', '#8e3fbf'],
      ['Bougainvillier grimpant (fuchsia)', 'Fuchsia grimpant', '#b61f78', '#d4278a', 'grimpant'],
    ],
  },
  {
    base: 'Hibiscus', model: 'Hibiscus', variant: 'Rouge', swatch: '#e8262f', flower: '#e8262f',
    add: [
      ['Hibiscus (rose)', 'Rose', '#f07aa8', '#f07aa8'],
      ['Hibiscus (jaune)', 'Jaune', '#f5c22e', '#f5c22e'],
      ['Hibiscus (orange)', 'Orange', '#f2802a', '#f2802a'],
      ['Hibiscus (blanc)', 'Blanc', '#f7f3ea', '#f7f3ea'],
    ],
  },
  {
    base: 'Kalanchoe', model: 'Kalanchoe', variant: 'Orange', swatch: '#f2552a', flower: '#f2552a',
    add: [
      ['Kalanchoe (rouge)', 'Rouge', '#d8202c', '#d8202c'],
      ['Kalanchoe (rose)', 'Rose', '#f06b9b', '#f06b9b'],
      ['Kalanchoe (jaune)', 'Jaune', '#f5c62e', '#f5c62e'],
      ['Kalanchoe (blanc)', 'Blanc', '#f7f3ea', '#f7f3ea'],
    ],
  },
  {
    base: 'Coleus', model: 'Coleus', variant: 'Pourpre & vert', swatch: '#8c2050',
    add: [
      ['Coleus (lime)', 'Lime & rouge', '#a6c84a'],
      ['Coleus (pourpre foncé)', 'Pourpre foncé', '#4a1430'],
    ],
  },
  {
    base: 'Jasmin (فل)', model: 'Jasmin', variant: 'En buisson', swatch: '#ffffff', flower: '#ffffff',
    add: [['Jasmin grimpant sur arceau', 'Grimpant sur arceau', '#e9f2e4', '#ffffff', 'grimpant']],
  },
  {
    base: 'Pothos', model: 'Pothos', variant: 'Retombant', swatch: '#3e7d34', habit: 'retombant',
    add: [['Pothos sur tuteur', 'Grimpant sur tuteur', '#5b8f3a', null, 'grimpant']],
  },
  {
    base: 'Rosier', model: 'Rosier', variant: 'Rouge', swatch: '#c8102e', flower: '#c8102e',
    add: [
      ['Rosier (rose)', 'Rose', '#f07aa8', '#f07aa8'],
      ['Rosier (blanc)', 'Blanc', '#fbf6ea', '#fbf6ea'],
      ['Rosier (jaune)', 'Jaune', '#f5c62e', '#f5c62e'],
    ],
  },
];
