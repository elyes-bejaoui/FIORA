// =====================================================================
// Version 15 : achat du 7 décembre 2026
// - Cordyline 'Red Edge' (plante achetée 8 DT, vendue 20 DT seule)
// - Pot ventru martelé émaillé vert d'eau (acheté 25 DT, vendu 35 DT seul)
// - La composition des deux : 55 DT
// =====================================================================

export const v15Plant = {
  name: "Cordyline 'Red Edge'", arabic_name: 'كوردلين', latin_name: 'Cordyline fruticosa', emoji: '🌿',
  category: 'interieur', size: 'moyen', gamme: 'normal', purchase_price: 8, stock_qty: 0, in_shop: 1,
  image_url: '/uploads/fiora-cordyline.jpg',
  description: 'Feuillage vert bronze bordé de rose fuchsia, sur des tiges rouges. Une plante graphique et colorée qui donne tout de suite du caractère à un salon ou une entrée.',
  season_note: 'Croissance au printemps et en été ; repos en hiver.',
  difficulty: 2,
  light: 'Beaucoup de lumière vive, sans soleil brûlant de midi. Plus elle a de lumière, plus le bord rose est vif ; à l’ombre les feuilles redeviennent vertes.',
  water_summer: 'Quand les 2–3 premiers cm de terre sont secs (environ 1 à 2 fois par semaine). Vider la soucoupe : elle craint l’eau qui stagne.',
  water_winter: 'Tous les 10 à 15 jours, juste pour que la motte ne sèche pas complètement.',
  temperature: '15 à 30 °C. Jamais en dessous de 10 °C : les nuits froides abîment les feuilles.',
  humidity: 'Aime l’air humide : vaporiser les feuilles en été ou poser le pot sur une soucoupe de billes d’argile humides.',
  soil: 'Terreau universel + un peu de perlite ou de sable, bien drainé.',
  fertilizer: 'Engrais plantes vertes toutes les 3 semaines d’avril à septembre, rien en hiver.',
  repotting: 'Tous les 2 ans au printemps, dans un pot un peu plus grand. Retirer le sac plastique de pépinière au rempotage.',
  propagation: 'Très facile : bouture de tête, ou tronçons de tige (cannes) de 5–8 cm posés à plat sur du terreau humide, au chaud.',
  toxicity_level: 'toxique',
  toxicity: 'Toxique pour les chats et les chiens (vomissements). Hors de portée des animaux.',
  problems: 'Pointes brunes = air sec ou eau du robinet très calcaire/chlorée · feuilles qui verdissent = manque de lumière · taches et bords abîmés après le froid ou le vent · araignées rouges si l’air est sec.',
  tunis_tips: 'Dehors l’été uniquement à mi-ombre. Dès que les nuits passent sous 12 °C (de novembre à mars à Tunis), la rentrer près d’une fenêtre lumineuse. Arroser si possible avec de l’eau reposée une nuit.',
  water_need: 'moyen', wiki_title: 'Cordyline fruticosa', season_months: '4,5,6,7,8,9,10',
  placement: 'fenetre_lumineuse', placement_alt: 'exterieur_mi_ombre',
  placement_note: 'Près d’une fenêtre lumineuse (est ou ouest idéal), avec un voilage contre le soleil de l’après-midi. Loin de la clim et des radiateurs.',
  height_buy: 50, height_adult: 150, width_adult: 60,
  model: 'Cordyline', variant_name: 'Red Edge (bord rose)', variant_of: null, swatch: '#b0234a',
  flower_color: null, habit: null, cycle: null,
};

export const v15Pot = {
  name: 'Pot ventru martelé — Vert d’eau', material: 'céramique émaillée', category: 'unicolore', size: 'moyen',
  diameter_cm: 25, purchase_price: 25, stock_qty: 0, color: '#a9d9c2', accent: '#8cc4aa', pattern: 'none',
  has_drainage: 1, image_url: '/uploads/fiora-pot-vert-eau.jpg', in_shop: 1,
  model: 'Pot ventru martelé', color_name: 'Vert d’eau', shape: 'jarre', best_for: null,
};

export const v15Purchase = { date: '2026-12-07', plantPrice: 8, potPrice: 25, compoPrice: 55, compoPhoto: '/uploads/fiora-cordyline-compo.jpg' };
