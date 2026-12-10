// =====================================================================
// v8 : les pots de FIORA (d'après les photos d'Elyes).
// ⚠️ Prix d'achat ESTIMÉS d'après tes autres pots : corrige-les dans Coûts → Pots.
// colors : [nom de la couleur, couleur, couleur du décor, motif (optionnel)]
// best_for : plantes qui vont le mieux avec ce pot (noms séparés par |)
// =====================================================================
export const v8Pots = [
  {
    model: 'Pot boule émaillé', shape: 'boule', category: 'unicolore', material: 'céramique émaillée', size: 'moyen', diameter: 16, price: 6,
    best_for: 'Sansevieria|Kalanchoe|Portulacaria|Croton|Cactus|Arbre de jade|Aloe',
    colors: [['Blanc', '#f6f4ef'], ['Vert anis', '#9cc93a'], ['Turquoise', '#47b7c9'], ['Gris perle', '#c9c6c2'], ['Noir', '#2b2a2c'], ['Bleu ciel', '#6fb6e0']],
  },
  {
    model: 'Petite boule émaillée', shape: 'boule', category: 'unicolore', material: 'céramique émaillée', size: 'petit', diameter: 11, price: 4,
    best_for: 'Cactus|Echeveria|Haworthia|Kalanchoe|Sedum|Peperomia|Pilea|Aloe',
    colors: [['Blanc', '#f6f4ef'], ['Vert anis', '#9cc93a'], ['Turquoise', '#47b7c9']],
  },
  {
    model: 'Pot cylindre strié', shape: 'cylindre', category: 'unicolore', material: 'céramique émaillée', size: 'moyen', diameter: 15, price: 8,
    best_for: 'Zamioculcas|Cactus|Dracaena|Bambou|Yucca',
    colors: [['Blanc', '#f3f1ec'], ['Vert', '#3f8f3a'], ['Rouge', '#c8282c'], ['Bleu nuit', '#1f2f6b']],
  },
  {
    model: 'Grand pot de Nabeul fleuri', shape: 'urne', category: 'multicolore', material: 'céramique de Nabeul', size: 'grand', diameter: 26, price: 20, pattern: 'nabeul',
    best_for: 'Hibiscus|Euphorbia|Jasmin|Croton|Bougainvillier|Laurier|Citronnier|Bigaradier|Monstera',
    colors: [['Bord rouge', '#f7f5ef', '#c8202a'], ['Bord bleu', '#f7f5ef', '#1e3a8a'], ['Bord bleu gris', '#f7f5ef', '#8fa8cf'], ['Bord turquoise', '#f7f5ef', '#2fa6c9']],
  },
  {
    model: 'Petit pot de Nabeul', shape: 'cylindre', category: 'multicolore', material: 'céramique de Nabeul', size: 'petit', diameter: 11, price: 6, pattern: 'nabeul',
    best_for: 'Aloe|Haworthia|Echeveria|Basilic|Menthe|Kalanchoe',
    colors: [['Bleu', '#f7f5ef', '#1e3a8a']],
  },
  {
    model: 'Pot peint ventru', shape: 'jarre', category: 'multicolore', material: 'céramique peinte', size: 'moyen', diameter: 18, price: 15,
    best_for: 'Sansevieria|Pothos|Zamioculcas|Aloe|Cactus|Agave|Jasmin|Basilic|Romarin',
    colors: [
      ['Arabesques bleu', '#1f6fb5', '#f2c230', 'sicilien'],
      ['Arabesques rouge', '#c8302c', '#f2c230', 'sicilien'],
      ['Citrons', '#f5f3ee', '#f2c230', 'citrons'],
      ['Figues de Barbarie', '#f5f3ee', '#4f8f3a', 'figues'],
      ['Bleu tunisien', '#f5f3ee', '#1e3a8a', 'nabeul'],
    ],
  },
  {
    model: 'Jarre à anses émaillée', shape: 'anses', category: 'unicolore', material: 'céramique émaillée', size: 'moyen', diameter: 16, price: 10,
    best_for: 'Basilic|Menthe|Romarin|Thym|Pothos|Lierre|Géranium|Verveine',
    colors: [['Vert bouteille', '#2f7a3a'], ['Turquoise', '#2fa6d6'], ['Jaune', '#f2c21f'], ['Rouge', '#d02a2a'], ['Vert anis', '#a6d23a']],
  },
  {
    model: 'Petit bol de Nabeul', shape: 'boule', category: 'multicolore', material: 'céramique de Nabeul', size: 'petit', diameter: 11, price: 6, pattern: 'nabeul',
    best_for: 'Kalanchoe|Echeveria|Cactus|Haworthia|Peperomia',
    colors: [['Bord vert', '#f7f5ef', '#3f9a3a'], ['Bord rouge', '#f7f5ef', '#d0303a']],
  },
];

// Couleurs en plus pour le « Petit pot une couleur » (les petits pots coniques de tes photos)
export const v8ExtraColors = [
  ['Vert anis', '#a5cf3a'],
  ['Fuchsia', '#e0336f'],
  ['Gris', '#b9b5b2'],
  ['Bleu canard', '#3f8a95'],
];

// Plantes idéales pour tes pots déjà existants
export const v8BestFor = {
  'Terre cuite naturelle': 'Coleus|Cactus|Aloe|Lavande|Romarin|Géranium|Thym',
  'Mini pot terre cuite naturelle': 'Cactus|Echeveria|Haworthia|Sedum',
  'Petit pot une couleur': 'Aloe|Haworthia|Echeveria|Cactus|Sedum|Kalanchoe|Fittonia|Peperomia',
  'Grand pot décoré multicolore': 'Hibiscus|Croton|Monstera|Bougainvillier|Euphorbia',
  'Pot blanc et bleu peint': 'Jasmin|Euphorbia|Sansevieria|Pothos',
};
