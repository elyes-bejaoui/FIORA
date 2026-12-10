// =====================================================================
// Où placer chaque plante chez soi + tailles (en pot).
//   placement : endroit idéal   — placement_alt : autre endroit possible
//   fenetre_soleil     : intérieur, contre une fenêtre ensoleillée
//   fenetre_lumineuse  : intérieur, à 50 cm – 1 m d'une fenêtre, sans soleil brûlant
//   piece_claire       : intérieur, pièce claire, à 2 – 3 m de la fenêtre
//   exterieur_soleil   : balcon / terrasse / jardin en plein soleil
//   exterieur_mi_ombre : balcon / terrasse, soleil du matin et ombre l'après-midi
// Tailles en cm : height_buy (plante seule, à l'achat), height_adult (adulte en pot),
// width_adult (largeur adulte en pot).
// =====================================================================

// [placement, placement_alt, height_buy, height_adult, width_adult, note]
export const placements = {
  "Croton 'Gold Dust'": ['fenetre_lumineuse', null, 35, 90, 50, "À moins d’1 m d’une fenêtre lumineuse (idéal : fenêtre est ou ouest). Le soleil doux du matin lui donne ses couleurs ; un voilage contre le soleil brûlant de l’après-midi. Loin de la clim et des courants d’air."],
  'Sansevieria': ['piece_claire', 'fenetre_lumineuse', 40, 90, 35, "Elle va presque partout : salon, chambre, entrée claire, même à 2–3 m de la fenêtre. Plus elle a de lumière, plus elle pousse vite."],
  'Géranium': ['exterieur_soleil', 'fenetre_soleil', 25, 50, 40, "Sur le balcon ou le rebord de fenêtre, au soleil. À l’intérieur, il ne fleurit que collé à une vitre très ensoleillée."],
  'Euphorbia milii (blanche)': ['exterieur_soleil', 'fenetre_soleil', 30, 80, 50, "En plein soleil sur le balcon ou la terrasse, ou derrière une fenêtre plein sud. Attention aux épines près d’un passage."],
  'Portulacaria afra (jade nain)': ['fenetre_soleil', 'exterieur_soleil', 20, 60, 40, "Sur le rebord d’une fenêtre bien ensoleillée, ou dehors au soleil."],
  'Jasmin (فل)': ['exterieur_soleil', null, 50, 200, 80, "Sur le balcon ou la terrasse au soleil, contre un mur ou un treillis pour qu’il grimpe. Près d’une porte ou d’une fenêtre pour profiter du parfum le soir."],
  'Aloe vera': ['fenetre_soleil', 'exterieur_soleil', 25, 50, 50, "Sur le rebord d’une fenêtre très lumineuse ou sur le balcon. Un peu d’ombre l’après-midi en juillet–août."],
  'Coleus': ['exterieur_mi_ombre', 'fenetre_lumineuse', 25, 60, 40, "Balcon avec soleil du matin et ombre l’après-midi, ou près d’une fenêtre lumineuse à l’intérieur. Le soleil de midi brûle ses couleurs."],
  'Hibiscus': ['exterieur_soleil', 'fenetre_soleil', 50, 150, 80, "Terrasse ou balcon en plein soleil, à l’abri du vent. Un peu d’ombre l’après-midi en plein été."],
  'Cactus': ['fenetre_soleil', 'exterieur_soleil', 15, 40, 20, "Le plus près possible d’une fenêtre plein sud, ou dehors au soleil."],
  'Bougainvillier nain': ['exterieur_soleil', null, 50, 150, 100, "Dehors, à l’endroit le plus ensoleillé (au moins 6 h de soleil). Contre un mur chaud, c’est encore mieux."],
  'Pothos': ['fenetre_lumineuse', 'piece_claire', 25, 150, 40, "Près d’une fenêtre lumineuse, sans soleil direct. Parfait en hauteur (étagère, meuble) pour laisser ses tiges retomber."],
  'Kalanchoe': ['fenetre_soleil', 'exterieur_mi_ombre', 20, 35, 30, "Sur le rebord d’une fenêtre lumineuse avec un peu de soleil doux."],
  'Arbre de jade': ['fenetre_soleil', 'exterieur_soleil', 25, 80, 50, "Devant une fenêtre ensoleillée ou sur le balcon. Tourne le pot de temps en temps pour qu’il pousse droit."],
  'Rosier': ['exterieur_soleil', null, 40, 80, 50, "Dehors avec au moins 6 h de soleil ; une ombre légère l’après-midi en été."],
  'Lavande': ['exterieur_soleil', null, 30, 60, 60, "Dehors, en plein soleil. Elle n’aime pas l’intérieur."],
  'Romarin': ['exterieur_soleil', null, 30, 80, 60, "Dehors en plein soleil, près de la cuisine si possible."],
  'Basilic': ['exterieur_mi_ombre', 'fenetre_soleil', 20, 45, 30, "Rebord de fenêtre de la cuisine au soleil du matin, ou balcon avec ombre l’après-midi."],
  'Zamioculcas (ZZ)': ['piece_claire', 'fenetre_lumineuse', 40, 90, 60, "Dans une pièce claire, même un peu loin de la fenêtre : bureau, entrée, salon. Pas de soleil direct."],
  'Spathiphyllum': ['piece_claire', 'fenetre_lumineuse', 40, 70, 50, "Dans une pièce claire, sans soleil direct. Une salle de bain avec fenêtre lui plaît beaucoup."],
  'Monstera': ['fenetre_lumineuse', null, 60, 200, 120, "Au sol, à 1 m d’une grande fenêtre lumineuse, sans soleil direct. Prévois de la place : elle s’étale."],
  'Echeveria': ['fenetre_soleil', 'exterieur_soleil', 10, 15, 20, "Sur le rebord d’une fenêtre ensoleillée ou dehors au soleil."],
  'Ficus elastica': ['fenetre_lumineuse', null, 60, 200, 80, "Au sol près d’une fenêtre lumineuse ; un peu de soleil doux le matin. Ne le déplace pas trop souvent."],
  'Gazania': ['exterieur_soleil', null, 20, 30, 30, "Dehors en plein soleil : ses fleurs se ferment à l’ombre."],
  'Lantana': ['exterieur_soleil', null, 40, 120, 100, "Balcon ou terrasse en plein soleil."],
  'Pétunia': ['exterieur_soleil', null, 20, 30, 50, "Balcon ou jardinière au soleil ; un peu d’ombre l’après-midi en juillet–août."],
  'Pourpier à grandes fleurs': ['exterieur_soleil', null, 10, 20, 40, "Dehors à l’endroit le plus chaud et ensoleillé."],
  'Œillet': ['exterieur_soleil', null, 25, 40, 30, "Balcon ou rebord de fenêtre au soleil."],
  'Gerbera': ['fenetre_soleil', 'exterieur_mi_ombre', 30, 40, 35, "Près d’une fenêtre très lumineuse avec soleil du matin, ou sur le balcon à la mi-ombre."],
  'Chrysanthème': ['exterieur_soleil', 'fenetre_lumineuse', 35, 60, 50, "Balcon ou terrasse au soleil ; à l’intérieur, près d’une fenêtre lumineuse dans une pièce fraîche."],
  'Cyclamen': ['fenetre_lumineuse', null, 25, 30, 30, "Près d’une fenêtre lumineuse, dans une pièce fraîche (12–18 °C), loin du chauffage."],
  'Orchidée Phalaenopsis': ['fenetre_lumineuse', null, 45, 60, 30, "Près d’une fenêtre lumineuse, derrière un voilage (fenêtre est idéale). Jamais de soleil direct sur les feuilles."],
  'Anthurium': ['fenetre_lumineuse', 'piece_claire', 40, 60, 40, "Près d’une fenêtre lumineuse sans soleil direct, loin de la clim."],
  'Bégonia': ['exterieur_mi_ombre', 'fenetre_lumineuse', 20, 40, 35, "Balcon à la mi-ombre, ou près d’une fenêtre lumineuse sans soleil de midi."],
  'Gardénia': ['fenetre_lumineuse', 'exterieur_mi_ombre', 35, 100, 70, "Près d’une fenêtre très lumineuse avec soleil du matin. Il déteste être déplacé."],
  'Laurier-rose': ['exterieur_soleil', null, 80, 250, 150, "Terrasse ou jardin en plein soleil. Plante toxique : pas à portée des enfants et animaux."],
  'Plumbago': ['exterieur_soleil', 'exterieur_mi_ombre', 50, 200, 150, "Balcon ou terrasse au soleil ou à la mi-ombre, contre un mur ou un treillis."],
  'Géranium rosat': ['exterieur_soleil', null, 40, 100, 80, "Dehors au soleil, près d’un passage pour profiter de son parfum quand on le frôle."],
  'Menthe': ['exterieur_mi_ombre', 'fenetre_lumineuse', 20, 50, 60, "Balcon à la mi-ombre ou rebord de fenêtre de la cuisine, sans soleil brûlant."],
  'Agave': ['exterieur_soleil', 'fenetre_soleil', 30, 100, 100, "Dehors en plein soleil. Feuilles piquantes : loin des passages."],
  'Haworthia': ['fenetre_lumineuse', null, 10, 15, 20, "Près d’une fenêtre lumineuse, sans soleil brûlant : parfaite sur un bureau ou une étagère claire."],
  'Sedum': ['exterieur_soleil', 'fenetre_soleil', 10, 25, 40, "Dehors au soleil, ou sur le rebord d’une fenêtre ensoleillée."],
  'Yucca': ['fenetre_soleil', 'exterieur_soleil', 80, 250, 100, "Au sol, juste à côté d’une grande fenêtre ensoleillée, ou sur la terrasse."],
  'Oiseau de paradis': ['exterieur_soleil', 'fenetre_soleil', 70, 150, 100, "Terrasse en plein soleil pour qu’il fleurisse ; à l’intérieur, devant une grande baie vitrée."],
  'Calathea': ['piece_claire', null, 40, 70, 50, "Dans une pièce claire et humide (salle de bain avec fenêtre), sans aucun soleil direct."],
  'Philodendron': ['fenetre_lumineuse', 'piece_claire', 40, 150, 80, "Près d’une fenêtre lumineuse sans soleil direct ; supporte une pièce plus sombre."],
  'Plante araignée': ['fenetre_lumineuse', 'piece_claire', 20, 40, 50, "Près d’une fenêtre lumineuse, idéale en hauteur ou en suspension pour ses rejets."],
  'Lierre': ['exterieur_mi_ombre', 'piece_claire', 25, 150, 60, "Balcon à la mi-ombre ou pièce claire, en hauteur pour laisser retomber les tiges."],
  'Dieffenbachia': ['fenetre_lumineuse', null, 60, 150, 70, "Près d’une fenêtre lumineuse, sans soleil direct. Toxique : pas à portée des enfants."],
  'Palmier Areca': ['fenetre_lumineuse', null, 80, 200, 100, "Au sol près d’une grande fenêtre lumineuse, sans soleil de midi."],
  'Fougère de Boston': ['fenetre_lumineuse', 'piece_claire', 35, 70, 80, "Près d’une fenêtre lumineuse sans soleil, dans une pièce humide ; superbe en suspension."],
  'Pervenche de Madagascar': ['exterieur_soleil', null, 25, 45, 40, "Balcon ou terrasse en plein soleil."],
  'Hoya': ['fenetre_lumineuse', null, 25, 150, 40, "Près d’une fenêtre lumineuse avec un peu de soleil doux ; en hauteur pour laisser pendre les tiges."],
};
