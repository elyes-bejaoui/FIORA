// =====================================================================
// Version 19 : plantes grasses, cactus et aloès pour les COUPES MIXTES
// (plusieurs plantes dans un seul pot, comme sur les comptes Instagram de succulentes).
//  - 33 nouvelles plantes dans le dictionnaire (hors boutique, stock 0) ;
//  - une « famille » (succ_type) pour filtrer les plantes grasses ;
//  - 9 pots adaptés (coupes basses, verre, rondin, jardinière) ;
//  - 9 compositions prêtes (8 coupes + 1 lot de mini verres).
// Prix d'achat = ESTIMATIONS à vérifier chez tes fournisseurs (modifiables dans Coûts).
// =====================================================================

const base = { stock_qty: 0, in_shop: 0, category: 'succulente', water_need: 'sec', cycle: null, habit: null };

const SOIL = 'Mélange plantes grasses : moitié terreau, moitié sable grossier ou pouzzolane, avec du gravier au fond.';
const FERT = 'Engrais cactus (pauvre en azote) une fois par mois de mars à septembre, rien en hiver.';
const HUM = 'Air sec ; craint l’eau qui stagne.';
const REPOT = 'Tous les 2 à 3 ans au printemps, dans un pot à peine plus grand avec un trou de drainage.';
const W_SUM = 'Tous les 10 à 15 jours, seulement quand la terre est sèche sur toute la hauteur.';
const W_WIN = 'Une fois par mois environ, pas du tout s’il fait frais et humide.';
const ALL = '1,2,3,4,5,6,7,8,9,10,11,12';

const p = (o) => ({ ...base, soil: SOIL, fertilizer: FERT, humidity: HUM, repotting: REPOT, water_summer: W_SUM, water_winter: W_WIN, difficulty: 1, ...o });

// Familles de plantes grasses (filtre du dictionnaire)
export const SUCC_TYPES = ['cactus', 'aloe', 'rosette', 'crassula', 'retombante', 'euphorbe', 'autre'];

export const v19Plants = [
  // ------------------------------- Cactus -------------------------------
  p({
    succ_type: 'cactus', name: 'Mammillaria', arabic_name: 'صبار ماميلاريا', latin_name: 'Mammillaria', emoji: '🌵', size: 'petit', gamme: 'appel', purchase_price: 4, wiki_title: 'Mammillaria',
    description: 'Petit cactus en boule couvert de fines épines blanches ou dorées. Au printemps, il forme une couronne de petites fleurs roses, blanches ou crème autour du sommet.',
    season_note: 'Fleurit au printemps, après un hiver au sec et au frais.',
    light: 'Plein soleil ou très forte lumière (fenêtre sud ou ouest).', water_winter: 'Pas d’eau de décembre à février : ce repos au sec le fait fleurir.',
    temperature: '5 à 40 °C. Un hiver frais (8 à 15 °C) aide la floraison.',
    propagation: 'Rejets autour de la boule : les détacher au printemps et laisser sécher 2 jours avant de planter.', toxicity_level: 'aucune', toxicity: 'Non toxique, mais les épines piquent.',
    problems: 'Pourriture à la base si l’eau stagne · cochenilles farineuses (amas blancs) entre les épines.',
    tunis_tips: 'Le cactus idéal pour les coupes : il reste petit et rond. Mélange des épines blanches et dorées pour le contraste.',
    season_months: '3,4,5', placement: 'fenetre_soleil', placement_alt: 'exterieur_soleil', placement_note: 'Rebord de fenêtre en plein soleil ou balcon.', height_buy: 6, height_adult: 15, width_adult: 15,
  }),
  p({
    succ_type: 'cactus', name: 'Coussin de belle-mère', arabic_name: 'كرسي الحماة', latin_name: 'Echinocactus grusonii', emoji: '🌵', size: 'moyen', gamme: 'normal', purchase_price: 10, wiki_title: 'Echinocactus grusonii',
    description: 'Gros cactus en boule aux côtes régulières et aux épines dorées. Il pousse lentement et devient une vraie pièce de collection.',
    season_note: 'Toute l’année ; pousse surtout au printemps et en automne.',
    light: 'Plein soleil ; à l’intérieur, la fenêtre la plus lumineuse.', water_winter: 'Presque rien de novembre à février.',
    temperature: '5 à 45 °C ; craint le gel prolongé.',
    propagation: 'Semis, très lent : en pratique on l’achète.', toxicity_level: 'aucune', toxicity: 'Non toxique ; épines très dures, le manipuler avec un journal plié.',
    problems: 'Brûlures blanches ou brunes s’il passe d’un coup de l’ombre au plein soleil · pourriture si arrosé en hiver.',
    tunis_tips: 'Pièce maîtresse d’une grande coupe ou d’une jardinière. Habitue-le au soleil d’été petit à petit.',
    season_months: ALL, placement: 'exterieur_soleil', placement_alt: 'fenetre_soleil', placement_note: 'Terrasse ou fenêtre plein sud.', height_buy: 10, height_adult: 40, width_adult: 40,
  }),
  p({
    succ_type: 'cactus', name: 'Oreilles de lapin', arabic_name: 'أذن الأرنب', latin_name: 'Opuntia microdasys', emoji: '🐰', size: 'petit', gamme: 'appel', purchase_price: 5, wiki_title: 'Opuntia microdasys',
    description: 'Petit opuntia aux raquettes rondes couvertes de points de duvet blanc ou doré. Très mignon, mais ces points sont des glochides qui piquent.',
    season_note: 'Pousse au printemps et en été.',
    light: 'Plein soleil.', temperature: '5 à 40 °C.',
    propagation: 'Bouture de raquette : la détacher avec une pince, sécher une semaine, poser sur du sable sec.', toxicity_level: 'faible', toxicity: 'Non toxique, mais les glochides se plantent dans la peau et les yeux : loin des enfants et des animaux.',
    problems: 'Glochides qui se détachent au moindre contact · cochenilles.',
    tunis_tips: 'À manipuler avec des pinces et des gants épais. À éviter dans les coupes pour familles : vends-le seul, avec une étiquette « ne pas toucher ».',
    season_months: '4,5,6,7,8,9', placement: 'fenetre_soleil', placement_alt: 'exterieur_soleil', placement_note: 'Au soleil, hors de portée des mains.', height_buy: 10, height_adult: 40, width_adult: 40,
  }),
  p({
    succ_type: 'cactus', name: 'Figuier de Barbarie (jeune raquette)', arabic_name: 'الهندي (التين الشوكي)', latin_name: 'Opuntia ficus-indica', emoji: '🌵', size: 'moyen', gamme: 'appel', purchase_price: 3, wiki_title: 'Opuntia ficus-indica',
    description: 'Le « hindi » de nos campagnes, en jeune plante en pot. Une seule raquette enracinée donne une composition au caractère 100 % tunisien.',
    season_note: 'Raquettes à bouturer d’avril à juin.',
    light: 'Plein soleil.', water_summer: 'Tous les 15 jours en pot.', water_winter: 'Rien dehors : la pluie suffit.', temperature: '0 à 45 °C.',
    propagation: 'Bouture de raquette très facile : sécher 1 à 2 semaines puis enterrer d’un tiers dans du sable.', toxicity_level: 'faible', toxicity: 'Non toxique (fruits comestibles) ; épines et glochides piquent.',
    problems: 'Cochenille du figuier de Barbarie (amas blancs qui laissent un jus rouge) : à surveiller, elle a ravagé beaucoup de plants en Tunisie.',
    tunis_tips: 'Ne coûte presque rien : une raquette d’un proche suffit. En coupe, elle grandit vite : prévoir de la rempoter seule au bout d’un an.',
    season_months: '4,5,6,7,8,9', placement: 'exterieur_soleil', placement_alt: 'fenetre_soleil', placement_note: 'Dehors en plein soleil.', height_buy: 15, height_adult: 100, width_adult: 60,
  }),
  p({
    succ_type: 'cactus', name: 'Tête de vieillard', arabic_name: 'رأس الشيخ', latin_name: 'Cephalocereus senilis', emoji: '👴', size: 'moyen', gamme: 'normal', purchase_price: 10, difficulty: 2, wiki_title: 'Cephalocereus senilis',
    description: 'Cactus colonne couvert de longs poils blancs comme une chevelure. Très original, c’est le « cactus poilu » qui attire tous les regards dans une coupe.',
    season_note: 'Toute l’année ; pousse très lentement.',
    light: 'Plein soleil : c’est ce qui garde ses poils bien blancs.', water_summer: 'Tous les 15 jours, en arrosant la terre sans mouiller les poils.', water_winter: 'Pas d’eau de novembre à février.',
    temperature: '8 à 40 °C ; craint le froid humide.', humidity: 'Air sec : l’humidité salit et feutre les poils.',
    propagation: 'Semis, très lent : on l’achète.', toxicity_level: 'aucune', toxicity: 'Non toxique.',
    problems: 'Poils gris si on les mouille ou s’il manque de lumière · cochenilles cachées dans les poils.',
    tunis_tips: 'Jamais d’arrosage par le dessus. Au centre d’une coupe, ses poils blancs ressortent à côté des rosettes vertes ou roses.',
    season_months: ALL, placement: 'fenetre_soleil', placement_alt: 'exterieur_soleil', placement_note: 'Fenêtre plein soleil.', height_buy: 12, height_adult: 40, width_adult: 12,
  }),
  p({
    succ_type: 'cactus', name: 'Cierge (cactus colonne)', arabic_name: 'صبار العمود', latin_name: 'Cereus repandus', emoji: '🌵', size: 'moyen', gamme: 'normal', purchase_price: 8, wiki_title: 'Cereus repandus',
    description: 'Cactus en colonne bleu-vert aux côtes marquées, qui donne de la hauteur à une composition. Dehors, il devient un grand cierge ramifié.',
    season_note: 'Pousse au printemps et en été ; grandes fleurs blanches de nuit sur les vieux plants.',
    light: 'Plein soleil.', temperature: '3 à 45 °C.',
    propagation: 'Bouture de tige : couper, sécher 1 à 2 semaines, planter dans du sable sec.', toxicity_level: 'aucune', toxicity: 'Non toxique.',
    problems: 'Tige qui s’affine et s’allonge à l’ombre · pourriture si trop d’eau.',
    tunis_tips: 'Donne la verticale au fond d’une coupe ou d’une jardinière. Les grands sujets font de belles pièces d’entrée pour les villas.',
    season_months: '4,5,6,7,8,9', placement: 'exterieur_soleil', placement_alt: 'fenetre_soleil', placement_note: 'Terrasse ensoleillée.', height_buy: 20, height_adult: 150, width_adult: 30,
  }),
  p({
    succ_type: 'cactus', name: 'Cactus lune (greffé)', arabic_name: 'صبار القمر', latin_name: 'Gymnocalycium mihanovichii', emoji: '🔴', size: 'petit', gamme: 'appel', purchase_price: 6, difficulty: 2, wiki_title: 'Gymnocalycium mihanovichii',
    description: 'Petite boule rouge, orange, jaune ou rose greffée sur un cactus vert. Sans chlorophylle, elle vit grâce à son porte-greffe. Très colorée, elle plaît beaucoup en cadeau.',
    season_note: 'Très demandé en fin d’année pour les cadeaux.',
    light: 'Lumière vive sans soleil brûlant de midi : la boule colorée brûle vite.', water_summer: 'Tous les 10 jours quand la terre est sèche.', water_winter: 'Une fois par mois, à peine.',
    temperature: '10 à 35 °C ; craint le froid.',
    propagation: 'Greffe (technique) : en pratique, on l’achète.', toxicity_level: 'aucune', toxicity: 'Non toxique.',
    problems: 'Boule qui pâlit ou se ride au soleil direct · porte-greffe qui pourrit si trop arrosé · durée de vie souvent de quelques années.',
    tunis_tips: 'Parfait pour une coupe de Noël ou de fin d’année. Préviens le client que c’est une plante décorative à durée de vie limitée.',
    season_months: '11,12,1,2', placement: 'fenetre_lumineuse', placement_alt: 'piece_claire', placement_note: 'Près d’une fenêtre, sans soleil de midi.', height_buy: 10, height_adult: 15, width_adult: 8,
  }),
  p({
    succ_type: 'cactus', name: 'Bonnet d’évêque', arabic_name: 'قلنسوة الأسقف', latin_name: 'Astrophytum myriostigma', emoji: '⭐', size: 'petit', gamme: 'normal', purchase_price: 8, difficulty: 2, wiki_title: 'Astrophytum myriostigma',
    description: 'Cactus sans épines en forme d’étoile à 4 ou 5 côtes, couvert de petits points blancs. Fleurs jaunes au sommet en été.',
    season_note: 'Fleurs jaunes de mai à septembre.',
    light: 'Plein soleil ou très forte lumière.', water_winter: 'Pas d’eau de novembre à février.', temperature: '5 à 40 °C.',
    propagation: 'Semis : on l’achète.', toxicity_level: 'aucune', toxicity: 'Non toxique et sans épines.',
    problems: 'Très sensible à la pourriture : terre très drainante obligatoire.',
    tunis_tips: 'Le cactus « sans piquants » que les parents choisissent pour les chambres d’enfants. Sa forme d’étoile est très photogénique.',
    season_months: '5,6,7,8,9', placement: 'fenetre_soleil', placement_alt: 'exterieur_soleil', placement_note: 'Fenêtre ensoleillée.', height_buy: 6, height_adult: 20, width_adult: 15,
  }),
  p({
    succ_type: 'cactus', name: 'Echinopsis (cactus oursin)', arabic_name: 'صبار القنفذ', latin_name: 'Echinopsis', emoji: '🌵', size: 'petit', gamme: 'appel', purchase_price: 5, wiki_title: 'Echinopsis',
    description: 'Cactus en boule très facile qui fait beaucoup de rejets. Il donne de grandes fleurs en trompette blanches, roses ou rouges qui durent un ou deux jours.',
    season_note: 'Fleurit de mai à juillet après un hiver au sec.',
    light: 'Plein soleil.', water_winter: 'Au sec de décembre à février pour avoir des fleurs.', temperature: '0 à 40 °C ; très résistant.',
    propagation: 'Rejets nombreux, à détacher au printemps.', toxicity_level: 'aucune', toxicity: 'Non toxique.',
    problems: 'Pas de fleurs si l’hiver est trop chaud et trop arrosé.',
    tunis_tips: 'Le cactus des terrasses de nos grands-mères : ses rejets gratuits remplissent tes coupes à petit prix.',
    season_months: '5,6,7', placement: 'exterieur_soleil', placement_alt: 'fenetre_soleil', placement_note: 'Balcon ou terrasse en plein soleil.', height_buy: 8, height_adult: 25, width_adult: 25,
  }),
  p({
    succ_type: 'cactus', name: 'Cactus de Noël', arabic_name: 'صبار عيد الميلاد', latin_name: 'Schlumbergera truncata', emoji: '🌺', size: 'moyen', gamme: 'saison', purchase_price: 12, difficulty: 2, water_need: 'moyen', habit: 'retombant', wiki_title: 'Schlumbergera truncata',
    description: 'Cactus de forêt sans épines aux tiges plates retombantes, couvertes en hiver de fleurs roses, rouges, blanches ou saumon. Très différent des cactus du désert.',
    season_note: 'Fleurit de novembre à janvier : à vendre en décembre.',
    light: 'Lumière vive sans soleil direct.', water_summer: 'Une fois par semaine, quand la surface de la terre est sèche.', water_winter: 'Pendant la floraison, garder la terre légèrement humide.',
    temperature: '12 à 28 °C ; craint la forte chaleur et le gel.', humidity: 'Aime un air un peu humide.', soil: 'Terreau léger pour orchidées, ou terreau mélangé à des écorces.', fertilizer: 'Engrais fleurs une fois par mois d’avril à septembre.',
    repotting: 'Après la floraison, tous les 2 ou 3 ans ; il aime être un peu serré.',
    propagation: 'Bouture de 2 ou 3 segments au printemps, très facile.', toxicity_level: 'aucune', toxicity: 'Non toxique.',
    problems: 'Boutons qui tombent si on déplace le pot pendant la floraison · tiges molles si trop d’eau.',
    tunis_tips: 'Le cadeau de fin d’année. Ne le mélange pas aux cactus du désert dans une coupe (pas le même arrosage) : vends-le seul, en pot suspendu ou coloré.',
    season_months: '11,12,1', placement: 'fenetre_lumineuse', placement_alt: 'piece_claire', placement_note: 'Près d’une fenêtre lumineuse, sans soleil direct.', height_buy: 15, height_adult: 30, width_adult: 40,
  }),

  // ------------------------------- Euphorbes -------------------------------
  p({
    succ_type: 'euphorbe', name: 'Euphorbe cathédrale', arabic_name: 'فربيون ثلاثي', latin_name: 'Euphorbia trigona', emoji: '🌵', size: 'moyen', gamme: 'normal', purchase_price: 10, wiki_title: 'Euphorbia trigona',
    description: 'Ressemble à un cactus colonne à trois côtes, avec de petites feuilles. Il existe une forme rouge (« Rubra »). Pousse vite et donne de la hauteur.',
    season_note: 'Toute l’année.',
    light: 'Forte lumière, soleil du matin ; supporte la mi-ombre lumineuse.', water_summer: 'Tous les 10 jours quand la terre est sèche.', water_winter: 'Tous les 3 à 4 semaines.',
    temperature: '10 à 38 °C ; craint le froid.',
    propagation: 'Bouture de tige : rincer le latex, laisser sécher une semaine.', toxicity_level: 'toxique', toxicity: 'Sève blanche (latex) irritante pour la peau et très dangereuse pour les yeux. Toxique si avalée. Porter des gants.',
    problems: 'Perte des feuilles en hiver (normal) · tige qui penche vers la lumière.',
    tunis_tips: 'Gants et lunettes pour la bouturer. Ajoute une étiquette « sève irritante » sur les compositions vendues aux familles.',
    season_months: ALL, placement: 'fenetre_lumineuse', placement_alt: 'fenetre_soleil', placement_note: 'Près d’une fenêtre bien lumineuse.', height_buy: 20, height_adult: 120, width_adult: 30,
  }),
  p({
    succ_type: 'euphorbe', name: 'Euphorbe bâtons de feu', arabic_name: 'شجرة الأقلام', latin_name: 'Euphorbia tirucalli', emoji: '🔥', size: 'moyen', gamme: 'normal', purchase_price: 10, wiki_title: 'Euphorbia tirucalli',
    description: 'Arbuste aux tiges fines comme des crayons, qui deviennent orange et rouge vif au soleil et au frais. Une superbe touche de couleur dans une coupe.',
    season_note: 'Couleurs les plus vives de novembre à mars.',
    light: 'Plein soleil : plus il y a de soleil, plus il est rouge.', temperature: '5 à 40 °C.',
    propagation: 'Bouture de tige : rincer le latex, laisser sécher une semaine.', toxicity_level: 'toxique', toxicity: 'Latex très irritant, dangereux pour les yeux. Toxique. Gants et lunettes obligatoires.',
    problems: 'Redevient vert à l’ombre · tiges cassantes.',
    tunis_tips: 'Pour les clients adultes et les bureaux, pas pour les chambres d’enfants. En hiver, sa couleur feu attire l’œil sur les photos.',
    season_months: '11,12,1,2,3', placement: 'exterieur_soleil', placement_alt: 'fenetre_soleil', placement_note: 'En plein soleil.', height_buy: 20, height_adult: 100, width_adult: 50,
  }),

  // ------------------------------- Aloès et cousins -------------------------------
  p({
    succ_type: 'aloe', name: 'Aloès dentelle', arabic_name: 'ألوة الدانتيل', latin_name: 'Aloe aristata', emoji: '🪴', size: 'petit', gamme: 'appel', purchase_price: 4, wiki_title: 'Aloe aristata',
    description: 'Petite rosette compacte de feuilles vert foncé ponctuées de blanc, terminées par un fil. Fleurs orange en été. Reste petite : parfaite en coupe.',
    season_note: 'Fleurs orange de mai à juillet.',
    light: 'Soleil doux ou forte lumière.', temperature: '0 à 38 °C.',
    propagation: 'Rejets à la base, à séparer au printemps.', toxicity_level: 'faible', toxicity: 'Légèrement toxique pour les chats et les chiens.',
    problems: 'Rosette qui rougit au soleil fort (sans gravité) · pourriture au cœur si de l’eau y stagne.',
    tunis_tips: 'Fait beaucoup de rejets : une plante mère te donne des dizaines de petits plants gratuits pour tes coupes.',
    season_months: '3,4,5,6,9,10', placement: 'fenetre_soleil', placement_alt: 'exterieur_mi_ombre', placement_note: 'Fenêtre ensoleillée ou balcon à mi-ombre.', height_buy: 6, height_adult: 12, width_adult: 15,
  }),
  p({
    succ_type: 'aloe', name: 'Aloès tigre', arabic_name: 'ألوة النمر', latin_name: 'Gonialoe variegata', emoji: '🐯', size: 'petit', gamme: 'appel', purchase_price: 5, wiki_title: 'Gonialoe variegata',
    description: 'Aloès aux feuilles triangulaires rangées en étages, rayées de bandes blanches comme un tigre. Fleurs rouge corail à la fin de l’hiver.',
    season_note: 'Fleurs de février à avril.',
    light: 'Forte lumière, soleil du matin.', water_summer: 'Tous les 15 jours.', temperature: '3 à 38 °C.',
    propagation: 'Rejets au pied.', toxicity_level: 'faible', toxicity: 'Légèrement toxique pour les animaux.',
    problems: 'Pourriture si l’eau reste entre les feuilles.',
    tunis_tips: 'Son motif rayé contraste très bien avec des rosettes lisses (echeveria) dans une coupe.',
    season_months: '2,3,4', placement: 'fenetre_lumineuse', placement_alt: 'fenetre_soleil', placement_note: 'Près d’une fenêtre lumineuse.', height_buy: 8, height_adult: 20, width_adult: 15,
  }),
  p({
    succ_type: 'aloe', name: 'Aloès arborescent', arabic_name: 'الألوة الشجرية', latin_name: 'Aloe arborescens', emoji: '🪴', size: 'grand', gamme: 'normal', purchase_price: 6, wiki_title: 'Aloe arborescens',
    description: 'Grand aloès en touffe de rosettes portées par des tiges. En hiver, il se couvre d’épis de fleurs rouge orangé qui attirent les oiseaux.',
    season_note: 'Fleurit de décembre à février.',
    light: 'Plein soleil.', water_summer: 'Tous les 10 à 15 jours en pot.', water_winter: 'Rien dehors : la pluie suffit.', temperature: '-2 à 45 °C ; très résistant.',
    propagation: 'Bouture de rosette ou rejet, très facile.', toxicity_level: 'faible', toxicity: 'Légèrement toxique si avalé (laxatif).',
    problems: 'Presque aucun ; taches brunes après un gel.',
    tunis_tips: 'Très présent dans les jardins de Carthage et de La Marsa : demande des boutures aux voisins. À vendre en grand pot pour les terrasses.',
    season_months: '12,1,2', placement: 'exterieur_soleil', placement_alt: 'exterieur_mi_ombre', placement_note: 'Terrasse ou jardin.', height_buy: 25, height_adult: 150, width_adult: 100,
  }),
  p({
    succ_type: 'aloe', name: 'Aloès hybride coloré', arabic_name: 'ألوة ملونة', latin_name: 'Aloe × hybrides (Christmas Carol, Pink Blush…)', emoji: '🪴', size: 'petit', gamme: 'premium', purchase_price: 12, wiki_title: 'Aloe',
    description: 'Aloès de collection aux feuilles striées ou bordées de rose, rouge ou orange, avec de petites dents colorées. Donne une touche haut de gamme à une coupe.',
    season_note: 'Couleurs plus vives en hiver et au soleil.',
    light: 'Forte lumière, avec quelques heures de soleil pour garder les couleurs.', temperature: '5 à 38 °C.',
    propagation: 'Rejets à la base.', toxicity_level: 'faible', toxicity: 'Légèrement toxique pour les animaux.',
    problems: 'Couleurs qui pâlissent à l’ombre.',
    tunis_tips: 'À chercher chez les pépinières spécialisées ou via ton fournisseur en Europe. Une seule pièce justifie un prix premium.',
    season_months: '11,12,1,2,3', placement: 'fenetre_soleil', placement_alt: 'fenetre_lumineuse', placement_note: 'Fenêtre ensoleillée.', height_buy: 8, height_adult: 20, width_adult: 20,
  }),
  p({
    succ_type: 'aloe', name: 'Gasteria (langue de bœuf)', arabic_name: 'لسان الثور', latin_name: 'Gasteria', emoji: '👅', size: 'petit', gamme: 'appel', purchase_price: 5, wiki_title: 'Gasteria',
    description: 'Cousine de l’aloès aux feuilles épaisses en forme de langue, souvent rugueuses et tachetées. Elle supporte mieux l’ombre que la plupart des plantes grasses.',
    season_note: 'Petites fleurs tubulaires roses au printemps.',
    light: 'Lumière vive sans soleil brûlant ; tolère la mi-ombre.', temperature: '5 à 35 °C.',
    propagation: 'Rejets ou bouture de feuille.', toxicity_level: 'aucune', toxicity: 'Non toxique.',
    problems: 'Taches brunes au soleil de midi en été.',
    tunis_tips: 'La plante grasse à proposer pour un bureau ou un appartement peu ensoleillé, là où un cactus dépérirait.',
    season_months: '3,4,5', placement: 'piece_claire', placement_alt: 'fenetre_lumineuse', placement_note: 'Pièce claire, même sans soleil direct.', height_buy: 8, height_adult: 20, width_adult: 20,
  }),
  p({
    succ_type: 'aloe', name: 'Haworthia à fenêtres', arabic_name: 'هاورثيا الشفافة', latin_name: 'Haworthia cooperi', emoji: '💎', size: 'petit', gamme: 'normal', purchase_price: 6, wiki_title: 'Haworthia cooperi',
    description: 'Petite rosette aux feuilles gonflées et translucides au bout, qui brillent comme des perles de verre à la lumière.',
    season_note: 'Pousse surtout au printemps et en automne.',
    light: 'Lumière vive sans soleil direct.', water_summer: 'Tous les 15 jours ; elle ralentit en pleine chaleur.', temperature: '5 à 32 °C.',
    propagation: 'Division des touffes.', toxicity_level: 'aucune', toxicity: 'Non toxique.',
    problems: 'Feuilles molles et transparentes = trop d’eau.',
    tunis_tips: 'Superbe en terrarium ouvert ou en petit pot blanc, pour une composition « bijou ».',
    season_months: '3,4,10,11', placement: 'fenetre_lumineuse', placement_alt: 'piece_claire', placement_note: 'Bureau ou étagère près d’une fenêtre.', height_buy: 4, height_adult: 8, width_adult: 10,
  }),

  // ------------------------------- Rosettes -------------------------------
  p({
    succ_type: 'rosette', name: 'Plante fantôme', arabic_name: 'النبتة الشبح', latin_name: 'Graptopetalum paraguayense', emoji: '🌸', size: 'petit', gamme: 'appel', purchase_price: 3, habit: 'retombant', wiki_title: 'Graptopetalum paraguayense',
    description: 'Rosettes gris-rose nacrées qui s’allongent et retombent en vieillissant. Couleur poudrée très tendance dans les compositions.',
    season_note: 'Teintes rosées plus fortes en hiver et au soleil.',
    light: 'Plein soleil ou forte lumière.', temperature: '0 à 40 °C.',
    propagation: 'Chaque feuille tombée fait une nouvelle plante.', toxicity_level: 'aucune', toxicity: 'Non toxique.',
    problems: 'Rosette verte et allongée à l’ombre.',
    tunis_tips: 'Ta meilleure plante gratuite : pose les feuilles sur du sable sec, elles s’enracinent en 2 à 3 semaines. Parfaite pour déborder du bord d’une coupe.',
    season_months: '3,4,5,10,11', placement: 'fenetre_soleil', placement_alt: 'exterieur_soleil', placement_note: 'Au soleil.', height_buy: 6, height_adult: 15, width_adult: 25,
  }),
  p({
    succ_type: 'rosette', name: 'Pachyphytum (dragées)', arabic_name: 'الحلوى الحجرية', latin_name: 'Pachyphytum oviferum', emoji: '🍬', size: 'petit', gamme: 'normal', purchase_price: 5, difficulty: 2, wiki_title: 'Pachyphytum oviferum',
    description: 'Feuilles rondes et dodues bleu lavande poudré, comme des dragées. La pruine (poudre blanche) part au toucher.',
    season_note: 'Toute l’année.',
    light: 'Plein soleil ou forte lumière.', water_summer: 'Tous les 15 jours, sans mouiller les feuilles.', temperature: '5 à 38 °C.',
    propagation: 'Bouture de feuille.', toxicity_level: 'aucune', toxicity: 'Non toxique.',
    problems: 'Traces de doigts sur la pruine · pourriture si trop arrosé.',
    tunis_tips: 'Plante-la en dernier, en la tenant par la motte. Sa couleur lavande va très bien avec un pot blanc ou gris.',
    season_months: '3,4,5,10,11', placement: 'fenetre_soleil', placement_alt: 'fenetre_lumineuse', placement_note: 'Fenêtre ensoleillée.', height_buy: 6, height_adult: 12, width_adult: 15,
  }),
  p({
    succ_type: 'rosette', name: 'Joubarbe', arabic_name: 'الخالدة', latin_name: 'Sempervivum', emoji: '🌹', size: 'petit', gamme: 'appel', purchase_price: 3, wiki_title: 'Sempervivum',
    description: 'Petites rosettes serrées vertes, rouges ou bordeaux qui forment des coussins grâce à leurs nombreux bébés.',
    season_note: 'Pousse au printemps et en automne ; souffre en plein été.',
    light: 'Soleil le matin, ombre légère l’après-midi en été.', water_summer: 'Tous les 7 à 10 jours en été.', temperature: '-10 à 32 °C ; préfère le frais.',
    propagation: 'Les petites rosettes se détachent et s’enracinent seules.', toxicity_level: 'aucune', toxicity: 'Non toxique.',
    problems: 'Rosettes qui fondent si elles cuisent au soleil d’été à Tunis · la rosette mère meurt après sa floraison (normal).',
    tunis_tips: 'À vendre plutôt d’octobre à mai ; à mi-ombre en été. Ses rouges font de beaux contrastes dans un rondin de bois.',
    season_months: '10,11,12,1,2,3,4,5', placement: 'exterieur_mi_ombre', placement_alt: 'fenetre_lumineuse', placement_note: 'Balcon à mi-ombre.', height_buy: 4, height_adult: 10, width_adult: 15,
  }),
  p({
    succ_type: 'rosette', name: 'Aeonium (rose noire)', arabic_name: 'أيونيوم', latin_name: 'Aeonium arboreum', emoji: '🖤', size: 'moyen', gamme: 'normal', purchase_price: 8, wiki_title: 'Aeonium arboreum',
    description: 'Rosettes en forme de fleur au bout de tiges, vertes ou presque noires selon la variété (« Zwartkop »). Très graphique, elle donne de la hauteur et du chic à une coupe.',
    season_note: 'Pousse en hiver ; se repose en été (rosettes qui se referment).',
    light: 'Soleil du matin ; ombre légère en été.', water_summer: 'Très peu en été (tous les 15 à 20 jours) : c’est son repos.', water_winter: 'Tous les 10 jours en hiver : c’est sa saison de croissance.',
    temperature: '3 à 35 °C ; craint le gel et les fortes chaleurs.',
    propagation: 'Bouture de rosette avec sa tige, très facile.', toxicity_level: 'aucune', toxicity: 'Non toxique.',
    problems: 'Rosettes fermées et feuilles qui tombent en été (normal) · pourriture de la tige si trop d’eau en été.',
    tunis_tips: 'Pousse très bien dans le climat de La Marsa. À l’inverse des autres plantes grasses, on l’arrose plus en hiver qu’en été. La variété noire se vend en premium.',
    season_months: '11,12,1,2,3,4', placement: 'exterieur_mi_ombre', placement_alt: 'fenetre_soleil', placement_note: 'Balcon lumineux, à l’abri du soleil de midi en été.', height_buy: 15, height_adult: 60, width_adult: 40,
  }),

  // ------------------------------- Crassula et kalanchoe -------------------------------
  p({
    succ_type: 'crassula', name: 'Crassula chapelet', arabic_name: 'السبحة', latin_name: 'Crassula perforata', emoji: '📿', size: 'petit', gamme: 'appel', purchase_price: 4, wiki_title: 'Crassula perforata',
    description: 'Petites feuilles triangulaires empilées sur la tige comme les perles d’un chapelet, bordées de rouge au soleil.',
    season_note: 'Toute l’année.',
    light: 'Soleil ou forte lumière.', temperature: '3 à 38 °C.',
    propagation: 'Bouture de tige très facile.', toxicity_level: 'faible', toxicity: 'Légèrement toxique pour les animaux.',
    problems: 'Tiges qui se couchent à l’ombre.',
    tunis_tips: 'Excellente plante de remplissage : elle comble les trous entre les rosettes et retombe sur le bord.',
    season_months: '3,4,5,9,10,11', placement: 'fenetre_soleil', placement_alt: 'exterieur_soleil', placement_note: 'Au soleil.', height_buy: 8, height_adult: 20, width_adult: 20,
  }),
  p({
    succ_type: 'crassula', name: 'Jade Gollum', arabic_name: 'شجرة اليشم غولوم', latin_name: 'Crassula ovata ‘Gollum’', emoji: '🌳', size: 'petit', gamme: 'normal', purchase_price: 6, wiki_title: 'Crassula ovata',
    description: 'Variété de l’arbre de jade aux feuilles en petits tubes creux, rougis au bout. Ressemble à un mini-arbre corallien.',
    season_note: 'Petites fleurs étoilées blanches ou roses en hiver.',
    light: 'Plein soleil ou forte lumière.', temperature: '3 à 40 °C.',
    propagation: 'Bouture de tige ou de feuille.', toxicity_level: 'faible', toxicity: 'Toxique pour les chats et les chiens, comme l’arbre de jade.',
    problems: 'Feuilles ridées = soif · feuilles molles = trop d’eau.',
    tunis_tips: 'Se travaille en mini-bonsaï : un bon cadeau pour les hommes et les bureaux.',
    season_months: '11,12,1,2', placement: 'fenetre_soleil', placement_alt: 'exterieur_soleil', placement_note: 'Fenêtre ensoleillée.', height_buy: 10, height_adult: 50, width_adult: 40,
  }),
  p({
    succ_type: 'crassula', name: 'Crassula queue de lézard', arabic_name: 'ذيل السحلية', latin_name: 'Crassula muscosa', emoji: '🦎', size: 'petit', gamme: 'appel', purchase_price: 3, wiki_title: 'Crassula muscosa',
    description: 'Fines tiges couvertes de minuscules écailles vertes serrées, comme une petite forêt. Donne un effet « mousse » à une coupe.',
    season_note: 'Toute l’année.',
    light: 'Forte lumière, soleil doux.', temperature: '3 à 35 °C.',
    propagation: 'Bouture de tige : chaque morceau s’enracine.', toxicity_level: 'faible', toxicity: 'Légèrement toxique pour les animaux.',
    problems: 'Tiges qui sèchent au centre en plein soleil d’été.',
    tunis_tips: 'Pousse vite et se bouture sans fin : idéale pour remplir une coupe à petit coût.',
    season_months: '3,4,5,10,11', placement: 'fenetre_lumineuse', placement_alt: 'fenetre_soleil', placement_note: 'Près d’une fenêtre.', height_buy: 8, height_adult: 25, width_adult: 25,
  }),
  p({
    succ_type: 'crassula', name: 'Plante panda', arabic_name: 'نبتة الباندا', latin_name: 'Kalanchoe tomentosa', emoji: '🐼', size: 'petit', gamme: 'appel', purchase_price: 5, wiki_title: 'Kalanchoe tomentosa',
    description: 'Feuilles grises couvertes d’un duvet doux comme du velours, avec des pointes brun chocolat. Les enfants adorent la toucher.',
    season_note: 'Toute l’année.',
    light: 'Soleil ou forte lumière.', temperature: '8 à 38 °C ; craint le froid.',
    propagation: 'Bouture de feuille ou de tige.', toxicity_level: 'toxique', toxicity: 'Toxique pour les chats et les chiens, comme les autres kalanchoe.',
    problems: 'Pourriture si on mouille le duvet · tige qui s’allonge à l’ombre.',
    tunis_tips: 'Son côté peluche fait vendre : fais des gros plans du duvet dans tes vidéos.',
    season_months: '3,4,5,9,10', placement: 'fenetre_soleil', placement_alt: 'fenetre_lumineuse', placement_note: 'Fenêtre ensoleillée.', height_buy: 10, height_adult: 40, width_adult: 25,
  }),
  p({
    succ_type: 'crassula', name: 'Mère de milliers', arabic_name: 'أم الآلاف', latin_name: 'Kalanchoe daigremontiana', emoji: '👶', size: 'petit', gamme: 'appel', purchase_price: 3, wiki_title: 'Kalanchoe daigremontiana',
    description: 'Plante étonnante qui produit des dizaines de bébés au bord de ses grandes feuilles dentelées. Ils tombent et repoussent partout.',
    season_note: 'Toute l’année.',
    light: 'Soleil ou forte lumière.', temperature: '5 à 40 °C.',
    propagation: 'Les bébés tombent et s’enracinent tout seuls.', toxicity_level: 'toxique', toxicity: 'Très toxique si elle est avalée, surtout pour les animaux.',
    problems: 'Envahissante : ses bébés colonisent les pots voisins.',
    tunis_tips: 'Pas pour les coupes (elle envahit tout). Plutôt une plante curiosité à petit prix, loin des animaux.',
    season_months: '3,4,5,6,9,10', placement: 'fenetre_soleil', placement_alt: 'exterieur_soleil', placement_note: 'Au soleil, seule dans son pot.', height_buy: 10, height_adult: 60, width_adult: 25,
  }),
  p({
    succ_type: 'crassula', name: 'Kalanchoe pagaies', arabic_name: 'كالانشو المجداف', latin_name: 'Kalanchoe luciae', emoji: '🍽️', size: 'moyen', gamme: 'normal', purchase_price: 8, wiki_title: 'Kalanchoe luciae',
    description: 'Grandes feuilles rondes et plates empilées comme des assiettes, vert pâle bordées de rouge vif au soleil et au frais.',
    season_note: 'Rouge le plus vif de novembre à mars.',
    light: 'Plein soleil pour garder le rouge.', temperature: '5 à 40 °C.',
    propagation: 'Rejets à la base.', toxicity_level: 'toxique', toxicity: 'Toxique pour les animaux.',
    problems: 'La rosette meurt après sa grande floraison, en laissant des rejets.',
    tunis_tips: 'Superbe seule dans un pot gris ou blanc : un produit « design » à vendre seul.',
    season_months: '11,12,1,2,3', placement: 'fenetre_soleil', placement_alt: 'exterieur_soleil', placement_note: 'Fenêtre ou balcon ensoleillé.', height_buy: 15, height_adult: 40, width_adult: 30,
  }),

  // ------------------------------- Retombantes -------------------------------
  p({
    succ_type: 'retombante', name: 'Collier de perles', arabic_name: 'عقد اللؤلؤ', latin_name: 'Curio rowleyanus', emoji: '📿', size: 'petit', gamme: 'normal', purchase_price: 8, difficulty: 2, habit: 'retombant', wiki_title: 'Curio rowleyanus',
    description: 'Tiges fines qui retombent, garnies de petites billes vertes comme un collier de perles. Magnifique en suspension ou au bord d’une coupe haute.',
    season_note: 'Petites fleurs blanches parfumées en hiver.',
    light: 'Lumière vive sans soleil de midi.', water_summer: 'Tous les 7 à 10 jours : des perles ridées = soif.', water_winter: 'Tous les 15 à 20 jours.',
    temperature: '8 à 32 °C ; craint la forte chaleur et le froid.',
    propagation: 'Bouture de tige posée sur la terre.', toxicity_level: 'toxique', toxicity: 'Toxique pour les animaux et les enfants s’ils mangent les perles.',
    problems: 'Tiges qui pourrissent sur une terre détrempée · perles qui sèchent au soleil fort.',
    tunis_tips: 'Se vend très bien sur Instagram en pot suspendu. Pot peu profond, terre très drainante.',
    season_months: '12,1,2,3,4', placement: 'fenetre_lumineuse', placement_alt: 'piece_claire', placement_note: 'En hauteur, près d’une fenêtre.', height_buy: 10, height_adult: 15, width_adult: 60,
  }),
  p({
    succ_type: 'retombante', name: 'Queue d’âne', arabic_name: 'ذيل الحمار', latin_name: 'Sedum morganianum', emoji: '🫐', size: 'petit', gamme: 'normal', purchase_price: 8, difficulty: 2, habit: 'retombant', wiki_title: 'Sedum morganianum',
    description: 'Longues tiges retombantes couvertes de feuilles bleu-vert serrées en tresse. Spectaculaire en suspension.',
    season_note: 'Toute l’année.',
    light: 'Forte lumière, soleil du matin.', temperature: '5 à 35 °C.',
    propagation: 'Chaque feuille tombée fait une nouvelle plante.', toxicity_level: 'aucune', toxicity: 'Non toxique.',
    problems: 'Les feuilles tombent au moindre choc : manipuler et livrer avec soin.',
    tunis_tips: 'Fragile au transport : livre-la toi-même, bien calée. Les feuilles tombées deviennent de nouvelles plantes pour tes coupes.',
    season_months: '3,4,5,9,10', placement: 'fenetre_lumineuse', placement_alt: 'fenetre_soleil', placement_note: 'En hauteur, près d’une fenêtre.', height_buy: 10, height_adult: 15, width_adult: 60,
  }),

  // ------------------------------- Autres -------------------------------
  p({
    succ_type: 'autre', name: 'Bâtons bleus', arabic_name: 'العصي الزرقاء', latin_name: 'Curio repens', emoji: '💙', size: 'petit', gamme: 'appel', purchase_price: 4, wiki_title: 'Curio repens',
    description: 'Petits doigts charnus bleu poudré qui forment un tapis. Le bleu est rare chez les plantes et fait ressortir toutes les autres.',
    season_note: 'Toute l’année.',
    light: 'Plein soleil pour garder le bleu.', temperature: '3 à 40 °C.',
    propagation: 'Bouture de tige très facile.', toxicity_level: 'faible', toxicity: 'Légèrement toxique si avalé.',
    problems: 'Devient vert et mou à l’ombre.',
    tunis_tips: 'Utilise-le comme tapis bleu entre des rosettes roses et vertes : effet garanti sur les photos.',
    season_months: '3,4,5,9,10,11', placement: 'fenetre_soleil', placement_alt: 'exterieur_soleil', placement_note: 'Au soleil.', height_buy: 6, height_adult: 20, width_adult: 30,
  }),
  p({
    succ_type: 'autre', name: 'Pierres vivantes', arabic_name: 'الحجارة الحية', latin_name: 'Lithops', emoji: '🪨', size: 'petit', gamme: 'premium', purchase_price: 8, difficulty: 3, wiki_title: 'Lithops',
    description: 'Minuscules plantes en forme de galets, faites de deux feuilles soudées. Elles imitent les cailloux du désert et font une fleur jaune ou blanche en automne.',
    season_note: 'Fleurs en octobre-novembre ; changent de feuilles au printemps.',
    light: 'Plein soleil doux, forte lumière.', water_summer: 'Presque rien en été (repos) : une petite gorgée par mois.', water_winter: 'Rien du tout pendant que les nouvelles feuilles se forment (janvier à avril).',
    temperature: '5 à 38 °C.', soil: 'Presque tout minéral : sable grossier, pouzzolane, très peu de terreau.', fertilizer: 'Pas d’engrais.', repotting: 'Rarement ; pot profond pour la racine.',
    propagation: 'Semis (lent) ou division.', toxicity_level: 'aucune', toxicity: 'Non toxique.',
    problems: 'Éclate ou pourrit si on l’arrose au mauvais moment : c’est la cause de perte n°1.',
    tunis_tips: 'Plante curiosité qui se vend cher mais délicate : toujours avec une fiche d’arrosage claire. Jamais dans une coupe arrosée normalement.',
    season_months: '10,11', placement: 'fenetre_soleil', placement_alt: 'fenetre_lumineuse', placement_note: 'Fenêtre ensoleillée.', height_buy: 3, height_adult: 4, width_adult: 6,
  }),
  p({
    succ_type: 'autre', name: 'Ficoïde (Delosperma)', arabic_name: 'الفيكويد', latin_name: 'Delosperma cooperi', emoji: '🌸', size: 'petit', gamme: 'appel', purchase_price: 3, wiki_title: 'Delosperma cooperi',
    description: 'Plante grasse couvre-sol qui se couvre de fleurs fuchsia brillantes au soleil. Résiste à la chaleur, au vent et aux embruns.',
    season_note: 'Fleurit d’avril à octobre.',
    light: 'Plein soleil (les fleurs se ferment à l’ombre).', water_summer: 'Une fois par semaine en pot.', temperature: '-5 à 45 °C.',
    propagation: 'Bouture de tige très facile au printemps.', toxicity_level: 'aucune', toxicity: 'Non toxique.',
    problems: 'Peu de fleurs à l’ombre · pourriture en sol lourd et humide l’hiver.',
    tunis_tips: 'Idéale pour les balcons face à la mer à Carthage et La Marsa. Plante de printemps à vendre en jardinière.',
    season_months: '4,5,6,7,8,9,10', placement: 'exterieur_soleil', placement_alt: 'fenetre_soleil', placement_note: 'Balcon en plein soleil.', height_buy: 5, height_adult: 10, width_adult: 40,
  }),
];

// Famille des plantes grasses déjà dans la base (variétés comprises)
export const v19ExistingTypes = {
  'Euphorbia milii (blanche)': 'euphorbe',
  'Portulacaria afra (jade nain)': 'crassula',
  'Aloe vera': 'aloe',
  Cactus: 'cactus',
  Kalanchoe: 'crassula',
  'Arbre de jade': 'crassula',
  Echeveria: 'rosette',
  'Pourpier à grandes fleurs': 'autre',
  Agave: 'autre',
  Haworthia: 'aloe',
  Sedum: 'rosette',
  'Rose du désert': 'autre',
};

// Prix d'achat estimés pour les plantes grasses encore à 0 DT (seulement si 0)
export const v19PriceFix = {
  Echeveria: 4, Haworthia: 4, Sedum: 3, Agave: 6, 'Arbre de jade': 6, 'Rose du désert': 12, 'Pourpier à grandes fleurs': 2,
};

// Pots pour coupes mixtes — prix ESTIMÉS, stock vide = « sur commande »
const potBase = { stock_qty: null, pattern: 'none', has_drainage: 1, image_url: null, in_shop: 1, model: null, color_name: null };
const SUCC_FOR = 'Cactus|Aloe|Echeveria|Haworthia|Sedum|Kalanchoe|Mammillaria|Gasteria|Crassula|Portulacaria';
export const v19Pots = [
  { ...potBase, name: 'Coupe basse terre cuite Ø25', material: 'terre cuite', category: 'naturel', size: 'moyen', diameter_cm: 25, purchase_price: 10, color: '#c2673f', accent: '#a4532f', shape: 'bol', best_for: SUCC_FOR },
  { ...potBase, name: 'Petite coupe terre cuite Ø18', material: 'terre cuite', category: 'naturel', size: 'petit', diameter_cm: 18, purchase_price: 6, color: '#c2673f', accent: '#a4532f', shape: 'bol', best_for: SUCC_FOR },
  { ...potBase, name: 'Coupe basse ciment — Gris', material: 'ciment', category: 'unicolore', size: 'moyen', diameter_cm: 25, purchase_price: 15, color: '#9b9a95', accent: '#7d7c78', shape: 'bol', best_for: SUCC_FOR },
  { ...potBase, name: 'Coupe émaillée — Blanc', material: 'céramique émaillée', category: 'unicolore', size: 'moyen', diameter_cm: 22, purchase_price: 12, color: '#f4f1ea', accent: '#dcd6ca', shape: 'bol', best_for: SUCC_FOR },
  { ...potBase, name: 'Coupe de Nabeul peinte', material: 'céramique de Nabeul', category: 'multicolore', size: 'moyen', diameter_cm: 25, purchase_price: 15, color: '#f4f1ea', accent: '#2f5683', pattern: 'waves', shape: 'bol', best_for: SUCC_FOR },
  // Réservés aux coupes (pas proposés seuls dans le composeur) — SANS trou de drainage
  { ...potBase, in_shop: 0, has_drainage: 0, name: 'Bocal terrarium en verre Ø20', material: 'verre', category: 'unicolore', size: 'moyen', diameter_cm: 20, purchase_price: 18, color: '#d6eaec', accent: '#b9d6d9', shape: 'boule', best_for: 'Haworthia|Echeveria|Crassula' },
  { ...potBase, in_shop: 0, has_drainage: 0, name: 'Mini verre à succulente Ø8', material: 'verre', category: 'unicolore', size: 'petit', diameter_cm: 8, purchase_price: 4, color: '#d6eaec', accent: '#b9d6d9', shape: 'cylindre', best_for: 'Haworthia|Echeveria|Mammillaria' },
  { ...potBase, in_shop: 0, name: 'Rondin de bois creusé (40 cm)', material: 'bois', category: 'naturel', size: 'grand', diameter_cm: 40, purchase_price: 12, color: '#8b6a4a', accent: '#6e5238', shape: 'bol', best_for: 'Echeveria|Sedum|Joubarbe' },
  { ...potBase, in_shop: 0, name: 'Jardinière terre cuite 40 cm', material: 'terre cuite', category: 'naturel', size: 'grand', diameter_cm: 40, purchase_price: 10, color: '#c2673f', accent: '#a4532f', shape: 'bol', best_for: SUCC_FOR },
];

// Compositions prêtes. pot = pot commun (coupe mixte) ; sinon chaque plante a son pot (itemPot).
// active : visible tout de suite (uniquement celles faisables avec ton stock actuel).
export const v19Coupes = [
  {
    name: 'Coupe Désert de Carthage', pot: 'Coupe basse terre cuite Ø25', price: 55, extra_cost: 3, active: 1, featured: 1,
    items: [['Aloe vera', 1], ['Cactus', 2], ['Portulacaria afra (jade nain)', 1]],
    description: 'Un aloe vera, deux cactus et un jade nain plantés ensemble dans une coupe basse en terre cuite, avec sable et cailloux décoratifs. Un arrosage tous les 15 jours en été suffit.',
  },
  {
    name: 'Mini coupe trio', pot: 'Petite coupe terre cuite Ø18', price: 42, extra_cost: 2, active: 1, featured: 0,
    items: [['Cactus', 2], ['Aloe vera', 1]],
    description: 'Deux cactus et un aloe vera dans une petite coupe en terre cuite. Le petit cadeau facile pour un bureau ou une étagère.',
  },
  {
    name: 'Coupe Rosettes pastel', pot: 'Coupe basse ciment — Gris', price: 79, extra_cost: 4, active: 0, featured: 0,
    items: [['Echeveria', 3], ['Plante fantôme', 1], ['Pachyphytum (dragées)', 1], ['Bâtons bleus', 1], ['Crassula chapelet', 1]],
    description: 'Rosettes vertes, roses et bleu poudré serrées dans une coupe en ciment gris : la composition « Instagram » par excellence.',
  },
  {
    name: 'Terrarium ouvert succulentes', pot: 'Bocal terrarium en verre Ø20', price: 69, extra_cost: 5, active: 0, featured: 0,
    items: [['Haworthia', 1], ['Haworthia à fenêtres', 1], ['Echeveria', 1], ['Crassula queue de lézard', 1]],
    description: 'Un petit paysage sous verre : couches de sable, galets et plantes grasses qui aiment la lumière douce. Arrosage à la cuillère, une fois par mois.',
  },
  {
    name: 'Coupe de Nabeul — Jardin tunisien', pot: 'Coupe de Nabeul peinte', price: 62, extra_cost: 3, active: 0, featured: 0,
    items: [['Figuier de Barbarie (jeune raquette)', 1], ['Aloe vera', 1], ['Agave', 1], ['Kalanchoe', 1]],
    description: 'Le hindi, l’aloe vera et l’agave de nos paysages, avec un kalanchoe en fleur, dans une coupe peinte de Nabeul. Un cadeau 100 % tunisien.',
  },
  {
    name: 'Coupe de Noël cactus lune', pot: 'Coupe émaillée — Blanc', price: 59, extra_cost: 3, active: 0, featured: 0,
    items: [['Cactus lune (greffé)', 2], ['Mammillaria', 1], ['Echinopsis (cactus oursin)', 1]],
    description: 'Deux cactus lune rouge et jaune entourés de cactus ronds, sur un lit de marbre blanc. La coupe de fin d’année.',
  },
  {
    name: 'Rondin succulent', pot: 'Rondin de bois creusé (40 cm)', price: 79, extra_cost: 5, active: 0, featured: 0,
    items: [['Echeveria', 3], ['Joubarbe', 2], ['Plante fantôme', 1], ['Sedum', 2]],
    description: 'Une bûche de bois creusée débordant de rosettes et de sedums : pièce de table ou de terrasse.',
  },
  {
    name: 'Jardinière bureau cactus & aloès', pot: 'Jardinière terre cuite 40 cm', price: 65, extra_cost: 3, active: 0, featured: 0,
    items: [['Aloe vera', 1], ['Cactus', 1], ['Gasteria (langue de bœuf)', 1], ['Haworthia', 1], ['Mammillaria', 1]],
    description: 'Une jardinière en terre cuite pour un bureau, un comptoir ou une réception, avec des plantes qui tolèrent la lumière d’intérieur.',
  },
  {
    name: 'Trio de mini verres', pot: null, itemPot: 'Mini verre à succulente Ø8', price: 45, extra_cost: 0, active: 0, featured: 0,
    items: [['Echeveria', 1], ['Haworthia', 1], ['Mammillaria', 1]],
    description: 'Trois mini succulentes chacune dans son petit verre. Idée de cadeaux d’invités (fiançailles, mariages, anniversaires) : prix dégressif par quantité.',
  },
];
