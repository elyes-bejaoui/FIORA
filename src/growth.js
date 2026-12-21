// =====================================================================
// Croissance & multiplication (réservé à l'administrateur)
// Pour chaque plante (clé = nom latin) : les méthodes de multiplication,
// les mois idéaux (climat de Tunis), le délai de germination / enracinement
// et les stades : [jours depuis le départ, hauteur en cm, stade, repère]
// repère : 'vente' = belle plante prête à vendre · 'fleur' = 1re floraison
// Valeurs moyennes en pépinière (bonnes conditions) : à ajuster selon ton expérience.
// =====================================================================

export const METHODS = {
  graine: { icon: '🌰', label: 'Semis (graine)' },
  bouture: { icon: '✂️', label: 'Bouture' },
  feuille: { icon: '🍃', label: 'Bouture de feuille' },
  rejet: { icon: '🌱', label: 'Rejet' },
  division: { icon: '🪓', label: 'Division de touffe' },
  marcottage: { icon: '🪢', label: 'Marcottage' },
  spores: { icon: '🦠', label: 'Spores' },
};

const M = (type, months, start, stages, note = '') => ({ type, months, start, stages, note });
const S = (d, cm, label, flag) => [d, cm, label, flag];

export const GROWTH = {
  'Codiaeum variegatum': [
    M('bouture', [4, 5, 6, 7], 'Racines en 4–6 sem à 25 °C, sous cloche (humidité)', [S(0, 12, 'Bouture de tête 10–15 cm'), S(35, 12, 'Racines formées'), S(70, 18, 'Reprise : 2–3 nouvelles feuilles'), S(180, 30, 'Belle plante en pot de 14', 'vente'), S(730, 60, 'Plante adulte')], 'Hormone de bouturage conseillée. Le latex irrite : gants.'),
    M('marcottage', [5, 6, 7], 'Racines en 6–8 sem dans la mousse humide', [S(0, 45, 'Marcotte aérienne posée'), S(50, 45, 'Racines visibles'), S(60, 45, 'Sevrage et mise en pot'), S(120, 50, 'Belle plante (déjà grande)', 'vente')], 'Donne tout de suite une grande plante.'),
  ],
  'Dracaena trifasciata': [
    M('division', [3, 4, 5, 6, 9], 'Reprise en 3–4 sem', [S(0, 20, 'Rejet séparé avec racines'), S(30, 22, 'Reprise'), S(120, 30, 'Nouvelle pousse'), S(240, 40, 'Belle plante', 'vente'), S(730, 70, 'Touffe adulte')], 'La méthode la plus rapide, et elle garde la bordure jaune.'),
    M('feuille', [4, 5, 6, 7, 8], 'Racines en 4–6 sem, 1re pousse en 3 mois', [S(0, 7, 'Segment de feuille 7 cm planté'), S(40, 7, 'Racines'), S(100, 10, '1er rejet sort de terre'), S(365, 20, 'Jeune plant'), S(730, 35, 'Belle plante', 'vente')], 'Attention : la bouture de feuille perd la bordure jaune (variétés panachées).'),
  ],
  'Pelargonium': [
    M('bouture', [2, 3, 4, 9, 10], 'Racines en 2–3 sem (terre sèche, pas de cloche)', [S(0, 10, 'Bouture 8–10 cm'), S(21, 10, 'Racines'), S(45, 15, 'Pincée, se ramifie'), S(90, 22, 'Belle plante en godet', 'vente'), S(120, 28, '1re floraison', 'fleur'), S(365, 45, 'Adulte')], 'Laisser sécher la coupe quelques heures. Peu d’eau.'),
    M('graine', [1, 2, 3], 'Germination 7–14 j à 21–24 °C', [S(0, 0, 'Semis'), S(10, 1, 'Levée'), S(30, 4, '4 vraies feuilles : repiquage'), S(70, 12, 'Jeune plant'), S(110, 20, 'Belle plante', 'vente'), S(130, 25, '1re floraison', 'fleur')], 'Semer sous abri chauffé en hiver pour vendre au printemps.'),
  ],
  'Euphorbia milii': [
    M('bouture', [4, 5, 6, 7, 8], 'Racines en 5–6 sem à 25 °C', [S(0, 10, 'Bouture séchée 2–3 j'), S(40, 10, 'Racines'), S(90, 13, 'Nouvelles feuilles'), S(180, 18, '1res fleurs', 'fleur'), S(300, 25, 'Belle plante', 'vente'), S(1095, 60, 'Adulte')], 'Rincer le latex à l’eau froide, gants obligatoires. Substrat très drainant.'),
  ],
  'Portulacaria afra': [
    M('bouture', [3, 4, 5, 6, 7, 8, 9], 'Racines en 3–4 sem', [S(0, 10, 'Bouture ressuyée 2 j'), S(25, 10, 'Racines'), S(60, 13, 'Nouvelles feuilles'), S(180, 20, 'Belle plante', 'vente'), S(730, 40, 'Adulte')], 'Très facile, presque 100 % de réussite.'),
  ],
  'Jasminum sambac': [
    M('bouture', [4, 5, 6, 7, 8], 'Racines en 4–6 sem (semi-aoûtée, 25 °C)', [S(0, 15, 'Bouture semi-aoûtée'), S(35, 15, 'Racines'), S(75, 22, 'Reprise, nouvelles pousses'), S(180, 40, 'Belle plante', 'vente'), S(240, 50, '1re floraison', 'fleur'), S(1095, 150, 'Adulte')], 'Hormone + cloche = meilleur taux de reprise.'),
    M('marcottage', [4, 5, 6], 'Racines en 6–8 sem', [S(0, 50, 'Marcotte (tige couchée en terre)'), S(50, 50, 'Racines'), S(70, 55, 'Sevrage'), S(120, 60, 'Belle plante', 'vente'), S(150, 65, 'Floraison', 'fleur')], 'Plus sûr que la bouture, plante plus grande.'),
  ],
  'Aloe barbadensis': [
    M('rejet', [3, 4, 5, 9, 10], 'Reprise en 3–4 sem', [S(0, 10, 'Rejet séparé (4–5 feuilles)'), S(7, 10, 'Séché 1 sem puis planté'), S(40, 12, 'Racines, reprise'), S(180, 20, 'Belle plante', 'vente'), S(730, 40, 'Adulte'), S(1095, 50, '1re floraison possible', 'fleur')], 'Ne pas arroser la 1re semaine après plantation.'),
  ],
  'Plectranthus scutellarioides': [
    M('bouture', [3, 4, 5, 6, 7, 8, 9], 'Racines dans l’eau en 7–10 j', [S(0, 10, 'Bouture 10 cm'), S(10, 10, 'Racines'), S(30, 18, 'Pincée, se ramifie'), S(60, 30, 'Belle plante', 'vente'), S(120, 50, 'Adulte')], 'La plus rapide. Pincer souvent pour un port touffu.'),
    M('graine', [2, 3, 4], 'Germination 10–14 j à 22–25 °C, à la lumière', [S(0, 0, 'Semis en surface (ne pas couvrir)'), S(12, 1, 'Levée'), S(35, 5, 'Couleurs visibles : repiquage'), S(70, 15, 'Jeune plant'), S(100, 25, 'Belle plante', 'vente')], ''),
  ],
  'Hibiscus rosa-sinensis': [
    M('bouture', [4, 5, 6, 7], 'Racines en 5–8 sem à 25 °C', [S(0, 15, 'Bouture semi-aoûtée 15 cm'), S(42, 15, 'Racines'), S(90, 22, 'Reprise'), S(240, 45, 'Belle plante', 'vente'), S(300, 55, '1re floraison', 'fleur'), S(1095, 150, 'Adulte')], 'Hormone indispensable, chaleur de fond si possible.'),
  ],
  'Cactaceae': [
    M('rejet', [4, 5, 6, 7, 8], 'Racines en 3–5 sem', [S(0, 5, 'Rejet séché 1 sem'), S(30, 5, 'Racines'), S(180, 7, 'Croissance visible'), S(365, 10, 'Belle plante', 'vente')], 'Le plus rapide pour la vente.'),
    M('graine', [3, 4, 5], 'Germination 2–4 sem à 25 °C', [S(0, 0, 'Semis en surface'), S(21, 0.3, 'Levée'), S(180, 1, 'Plantule'), S(365, 2, 'Repiquage'), S(730, 4, 'Jeune cactus'), S(1460, 8, 'Belle plante', 'vente')], 'Très lent : 3–4 ans avant la vente.'),
  ],
  'Bougainvillea': [
    M('bouture', [4, 5, 6, 7], 'Racines en 6–10 sem (lent), 25–28 °C', [S(0, 18, 'Bouture aoûtée 15–20 cm'), S(60, 18, 'Racines'), S(120, 30, 'Nouvelles tiges'), S(300, 60, 'Belle plante', 'vente'), S(365, 70, '1re floraison', 'fleur'), S(1095, 150, 'Adulte')], 'Ne jamais casser la motte au rempotage : racines fragiles.'),
    M('marcottage', [4, 5, 6], 'Racines en 8 sem', [S(0, 60, 'Marcotte posée'), S(56, 60, 'Racines'), S(80, 65, 'Sevrage'), S(150, 80, 'Belle plante', 'vente'), S(180, 90, 'Floraison', 'fleur')], 'Bien plus sûr que la bouture.'),
  ],
  'Epipremnum aureum': [
    M('bouture', [3, 4, 5, 6, 7, 8, 9], 'Racines dans l’eau en 2–3 sem', [S(0, 15, 'Bouture 2–3 nœuds'), S(14, 15, 'Racines'), S(45, 25, '1re nouvelle feuille, mise en terre'), S(120, 40, 'Belle plante (3 boutures/pot)', 'vente'), S(365, 100, 'Adulte retombante')], 'Mettre 3 à 5 boutures par pot pour un effet fourni.'),
  ],
  'Kalanchoe blossfeldiana': [
    M('bouture', [4, 5, 6, 7, 8, 9], 'Racines en 2–3 sem', [S(0, 7, 'Bouture 7 cm séchée 1 j'), S(21, 7, 'Racines'), S(60, 12, 'Jeune plant'), S(120, 18, 'Belle plante', 'vente'), S(180, 22, 'Floraison (jours courts : automne–hiver)', 'fleur')], 'Pour la floraison : 6 sem de nuits longues (14 h d’obscurité).'),
  ],
  'Crassula ovata': [
    M('bouture', [3, 4, 5, 6, 7, 8, 9], 'Racines en 3–4 sem', [S(0, 10, 'Bouture de tige séchée'), S(25, 10, 'Racines'), S(90, 13, 'Nouvelles feuilles'), S(365, 20, 'Belle plante', 'vente'), S(1825, 60, 'Adulte')], ''),
    M('feuille', [3, 4, 5, 6, 9], 'Racines + bébé en 4–5 sem', [S(0, 2, 'Feuille posée sur terre sèche'), S(30, 2, 'Racines + bébé'), S(180, 4, 'Petite rosette'), S(730, 12, 'Belle plante', 'vente')], 'Lent mais donne beaucoup de plants.'),
  ],
  'Rosa': [
    M('bouture', [10, 11, 12], 'Cal + racines en 6–10 sem', [S(0, 20, 'Bouture aoûtée 20 cm'), S(60, 20, 'Racines'), S(120, 28, 'Débourrement (printemps)'), S(240, 40, 'Belle plante', 'vente'), S(300, 45, '1re floraison', 'fleur'), S(730, 80, 'Adulte')], 'En Tunisie, l’automne est le meilleur moment. Les rosiers greffés poussent plus vite.'),
  ],
  'Lavandula': [
    M('bouture', [3, 4, 9, 10], 'Racines en 4–6 sem', [S(0, 10, 'Bouture à talon'), S(35, 10, 'Racines'), S(90, 15, 'Pincée'), S(180, 25, 'Belle plante', 'vente'), S(365, 40, '1re belle floraison', 'fleur'), S(730, 60, 'Adulte')], 'Substrat sableux, très peu d’eau.'),
    M('graine', [2, 3, 4], 'Germination 2–4 sem (3 sem au frigo avant)', [S(0, 0, 'Semis'), S(21, 1, 'Levée'), S(60, 5, 'Repiquage'), S(150, 15, 'Jeune plant'), S(270, 25, 'Belle plante', 'vente'), S(400, 35, '1re floraison', 'fleur')], 'Passage au froid obligatoire avant le semis.'),
  ],
  'Salvia rosmarinus': [
    M('bouture', [3, 4, 9, 10, 11], 'Racines en 5–8 sem', [S(0, 12, 'Bouture 10–12 cm'), S(42, 12, 'Racines'), S(100, 18, 'Reprise'), S(240, 30, 'Belle plante', 'vente'), S(365, 40, 'Floraison', 'fleur'), S(730, 80, 'Adulte')], 'Semis possible mais lent et irrégulier : préférer la bouture.'),
  ],
  'Ocimum basilicum': [
    M('graine', [3, 4, 5, 6], 'Germination 5–10 j à 20–25 °C', [S(0, 0, 'Semis'), S(7, 1, 'Levée'), S(21, 4, '2 paires de feuilles : repiquage'), S(42, 12, 'Pincer au-dessus du 3e étage'), S(60, 20, 'Belle plante', 'vente'), S(90, 40, 'Floraison (à pincer)', 'fleur')], 'Pas de froid : jamais sous 12 °C.'),
    M('bouture', [5, 6, 7, 8], 'Racines dans l’eau en 7–10 j', [S(0, 10, 'Bouture 10 cm'), S(10, 10, 'Racines'), S(30, 18, 'Mise en pot'), S(45, 22, 'Belle plante', 'vente')], ''),
  ],
  'Zamioculcas zamiifolia': [
    M('division', [3, 4, 5, 6], 'Reprise en 6–8 sem', [S(0, 40, 'Touffe divisée (rhizomes)'), S(60, 42, 'Reprise'), S(180, 50, 'Belle plante', 'vente'), S(730, 80, 'Adulte')], 'La seule méthode rapide.'),
    M('feuille', [4, 5, 6, 7, 8], 'Petit tubercule en 2–3 mois', [S(0, 8, 'Foliole plantée'), S(75, 8, 'Tubercule + racines'), S(240, 12, '1re nouvelle feuille'), S(540, 25, 'Jeune plant'), S(1095, 45, 'Belle plante', 'vente')], 'Très lent, mais donne beaucoup de plants.'),
  ],
  'Spathiphyllum': [
    M('division', [3, 4, 5, 6, 9], 'Reprise en 3–4 sem', [S(0, 25, 'Division (3–4 pousses)'), S(30, 27, 'Reprise'), S(120, 35, 'Belle plante', 'vente'), S(240, 40, 'Floraison', 'fleur'), S(730, 60, 'Adulte')], ''),
  ],
  'Monstera deliciosa': [
    M('bouture', [3, 4, 5, 6, 7, 8], 'Racines en 3–5 sem (eau ou sphaigne)', [S(0, 25, 'Bouture 1 nœud + 1 feuille'), S(30, 25, 'Racines'), S(75, 35, '1re nouvelle feuille'), S(240, 50, 'Belle plante', 'vente'), S(540, 80, 'Feuilles découpées'), S(1095, 150, 'Adulte')], 'Le nœud (et si possible une racine aérienne) est obligatoire.'),
  ],
  'Echeveria': [
    M('feuille', [3, 4, 5, 6, 9, 10], 'Racines + rosette en 3–4 sem', [S(0, 2, 'Feuille posée'), S(21, 2, 'Racines + rosette'), S(90, 3, 'Rosette 2–3 cm'), S(240, 6, 'Belle rosette', 'vente'), S(365, 10, 'Adulte, 1re floraison', 'fleur')], 'Feuille entière, détachée proprement. Pas d’eau avant les racines.'),
    M('rejet', [3, 4, 5, 9, 10], 'Racines en 3 sem', [S(0, 4, 'Rejet séparé'), S(21, 4, 'Racines'), S(120, 8, 'Belle plante', 'vente')], ''),
  ],
  'Ficus elastica': [
    M('bouture', [4, 5, 6, 7], 'Racines en 4–6 sem à 25 °C', [S(0, 20, 'Bouture de tête'), S(35, 20, 'Racines'), S(80, 28, '1re nouvelle feuille'), S(240, 45, 'Belle plante', 'vente'), S(730, 100, 'Adulte')], ''),
    M('marcottage', [4, 5, 6], 'Racines en 6–8 sem', [S(0, 55, 'Marcotte aérienne'), S(50, 55, 'Racines'), S(60, 55, 'Sevrage'), S(120, 60, 'Belle plante', 'vente')], 'Idéal pour récupérer le haut d’une plante dégarnie.'),
  ],
  'Gazania rigens': [
    M('graine', [2, 3, 4, 9], 'Germination 8–14 j à l’obscurité, 20 °C', [S(0, 0, 'Semis'), S(10, 1, 'Levée'), S(30, 4, 'Repiquage'), S(60, 10, 'Jeune plant'), S(80, 15, 'Belle plante', 'vente'), S(95, 20, '1re floraison', 'fleur')], ''),
    M('bouture', [8, 9], 'Racines en 3–4 sem', [S(0, 8, 'Bouture de pied'), S(25, 8, 'Racines'), S(60, 13, 'Belle plante', 'vente'), S(120, 18, 'Floraison', 'fleur')], ''),
  ],
  'Lantana camara': [
    M('bouture', [4, 5, 6, 7, 8], 'Racines en 3–4 sem', [S(0, 12, 'Bouture semi-aoûtée'), S(25, 12, 'Racines'), S(60, 20, 'Pincée'), S(120, 35, 'Belle plante', 'vente'), S(140, 40, 'Floraison', 'fleur'), S(730, 100, 'Adulte')], ''),
  ],
  'Petunia × hybrida': [
    M('graine', [1, 2, 3, 9], 'Germination 7–10 j à la lumière, 22–24 °C', [S(0, 0, 'Semis en surface'), S(8, 0.5, 'Levée'), S(35, 3, 'Repiquage'), S(60, 8, 'Pincer'), S(85, 15, 'Belle plante', 'vente'), S(95, 20, '1re floraison', 'fleur')], 'Graines minuscules : les mélanger avec du sable fin.'),
    M('bouture', [4, 5, 6, 7, 8], 'Racines en 10–14 j', [S(0, 8, 'Bouture'), S(12, 8, 'Racines'), S(35, 12, 'Belle plante', 'vente'), S(45, 15, 'Floraison', 'fleur')], 'Obligatoire pour les pétunias retombants (surfinia).'),
  ],
  'Portulaca grandiflora': [
    M('graine', [3, 4, 5, 6], 'Germination 7–14 j à 25 °C, à la lumière', [S(0, 0, 'Semis en surface'), S(10, 0.5, 'Levée'), S(30, 3, 'Repiquage'), S(50, 8, 'Belle plante', 'vente'), S(60, 10, '1re floraison', 'fleur')], ''),
    M('bouture', [5, 6, 7, 8], 'Racines en 5–7 j', [S(0, 6, 'Bouture'), S(7, 6, 'Racines'), S(25, 10, 'Belle plante', 'vente'), S(35, 12, 'Floraison', 'fleur')], 'Ultra rapide : idéal en été.'),
  ],
  'Dianthus caryophyllus': [
    M('graine', [2, 3, 4, 9, 10], 'Germination 7–14 j à 18–21 °C', [S(0, 0, 'Semis'), S(10, 1, 'Levée'), S(40, 5, 'Repiquage'), S(100, 15, 'Jeune plant'), S(150, 25, 'Belle plante', 'vente'), S(180, 35, '1re floraison', 'fleur')], ''),
    M('bouture', [3, 4, 9, 10], 'Racines en 3–4 sem', [S(0, 10, 'Bouture'), S(28, 10, 'Racines'), S(100, 20, 'Belle plante', 'vente'), S(150, 30, 'Floraison', 'fleur')], ''),
  ],
  'Gerbera jamesonii': [
    M('graine', [2, 3, 4], 'Germination 10–14 j à 22 °C (graines fraîches)', [S(0, 0, 'Semis (pointe vers le haut)'), S(12, 0.5, 'Levée'), S(40, 4, 'Repiquage'), S(100, 15, 'Jeune plant'), S(150, 25, 'Belle plante', 'vente'), S(160, 35, '1re floraison', 'fleur')], 'Les graines perdent vite leur pouvoir germinatif.'),
    M('division', [3, 4, 9], 'Reprise en 4 sem', [S(0, 20, 'Division'), S(30, 22, 'Reprise'), S(90, 28, 'Belle plante', 'vente'), S(120, 35, 'Floraison', 'fleur')], ''),
  ],
  'Chrysanthemum × morifolium': [
    M('bouture', [3, 4, 5, 6], 'Racines en 2–3 sem', [S(0, 8, 'Bouture'), S(18, 8, 'Racines'), S(40, 15, 'Pincer'), S(90, 30, 'Belle plante', 'vente'), S(180, 45, 'Floraison (automne, jours courts)', 'fleur')], 'Pincer jusqu’à fin juillet pour une boule fleurie.'),
    M('division', [3, 4], 'Reprise en 3 sem', [S(0, 15, 'Division'), S(25, 15, 'Reprise'), S(90, 30, 'Belle plante', 'vente')], ''),
  ],
  'Cyclamen persicum': [
    M('graine', [8, 9, 10], 'Germination 4–6 sem à l’obscurité, 18 °C', [S(0, 0, 'Semis (tremper 24 h)'), S(35, 0.5, 'Levée (petit tubercule)'), S(90, 3, 'Repiquage'), S(240, 10, 'Jeune plant'), S(420, 18, 'Belle plante', 'vente'), S(450, 25, '1re floraison (hiver)', 'fleur')], 'Très long : 13–15 mois du semis à la vente.'),
  ],
  'Phalaenopsis': [
    M('rejet', [4, 5, 6, 7, 8], 'Keiki séparé quand il a 3 racines de 5 cm', [S(0, 10, 'Keiki avec 3 racines'), S(60, 12, 'Reprise'), S(365, 20, 'Jeune plante'), S(730, 30, '1re hampe florale', 'fleur'), S(760, 50, 'Belle plante en fleur', 'vente')], 'Le semis se fait uniquement en laboratoire (in vitro).'),
  ],
  'Anthurium andraeanum': [
    M('division', [3, 4, 5, 6], 'Reprise en 5–6 sem', [S(0, 20, 'Rejet avec racines'), S(45, 22, 'Reprise'), S(180, 30, 'Belle plante', 'vente'), S(300, 40, 'Floraison', 'fleur')], ''),
  ],
  'Begonia': [
    M('bouture', [3, 4, 5, 6, 7, 8], 'Racines en 2–3 sem', [S(0, 8, 'Bouture de tige'), S(18, 8, 'Racines'), S(50, 15, 'Belle plante', 'vente'), S(70, 18, 'Floraison', 'fleur')], ''),
    M('graine', [1, 2, 3], 'Germination 14–21 j à 22 °C, à la lumière', [S(0, 0, 'Semis (graines poussière)'), S(15, 0.2, 'Levée'), S(50, 2, 'Repiquage'), S(100, 8, 'Jeune plant'), S(130, 15, 'Belle plante', 'vente'), S(140, 18, 'Floraison', 'fleur')], 'Arroser par le dessous uniquement.'),
  ],
  'Gardenia jasminoides': [
    M('bouture', [5, 6, 7, 8], 'Racines en 6–8 sem (chaleur + humidité)', [S(0, 10, 'Bouture semi-aoûtée'), S(50, 10, 'Racines'), S(120, 15, 'Reprise'), S(365, 30, 'Belle plante', 'vente'), S(540, 40, '1re floraison', 'fleur'), S(1095, 80, 'Adulte')], 'Terre acide, eau non calcaire.'),
  ],
  'Nerium oleander': [
    M('bouture', [4, 5, 6, 7, 8, 9], 'Racines dans l’eau en 3–5 sem', [S(0, 15, 'Bouture'), S(28, 15, 'Racines'), S(90, 25, 'Reprise'), S(300, 50, 'Belle plante', 'vente'), S(540, 80, '1re floraison', 'fleur'), S(1460, 200, 'Adulte')], 'Toxique : gants.'),
    M('graine', [3, 4], 'Germination 2–4 sem', [S(0, 0, 'Semis'), S(21, 1, 'Levée'), S(90, 8, 'Repiquage'), S(365, 35, 'Belle plante', 'vente'), S(900, 80, '1re floraison', 'fleur')], 'Couleur des fleurs non garantie.'),
  ],
  'Plumbago auriculata': [
    M('bouture', [4, 5, 6, 7, 8], 'Racines en 3–4 sem', [S(0, 12, 'Bouture'), S(28, 12, 'Racines'), S(75, 25, 'Pincée'), S(180, 50, 'Belle plante', 'vente'), S(240, 60, '1re floraison', 'fleur'), S(1095, 180, 'Adulte')], ''),
  ],
  'Pelargonium graveolens': [
    M('bouture', [3, 4, 5, 9, 10], 'Racines en 3 sem', [S(0, 10, 'Bouture'), S(21, 10, 'Racines'), S(60, 20, 'Pincée'), S(120, 35, 'Belle plante', 'vente'), S(365, 70, 'Adulte')], ''),
  ],
  'Mentha': [
    M('bouture', [3, 4, 5, 6, 7, 8, 9, 10], 'Racines dans l’eau en 7 j', [S(0, 10, 'Bouture'), S(7, 10, 'Racines'), S(25, 15, 'Mise en pot'), S(50, 25, 'Belle plante', 'vente'), S(120, 40, 'Adulte')], ''),
    M('division', [3, 4, 10], 'Reprise en 2 sem', [S(0, 10, 'Morceau de racine (stolon)'), S(15, 12, 'Reprise'), S(40, 25, 'Belle plante', 'vente')], ''),
  ],
  'Agave americana': [
    M('rejet', [3, 4, 5, 6, 9], 'Racines en 4–6 sem', [S(0, 15, 'Rejet séché 1 sem'), S(40, 15, 'Racines'), S(180, 20, 'Reprise'), S(730, 35, 'Belle plante', 'vente'), S(3650, 100, 'Adulte')], 'Fleurit après 10–25 ans, puis la plante meurt.'),
  ],
  'Haworthiopsis attenuata': [
    M('rejet', [3, 4, 5, 9, 10], 'Racines en 4 sem', [S(0, 3, 'Rejet'), S(30, 3, 'Racines'), S(180, 5, 'Reprise'), S(365, 8, 'Belle plante', 'vente'), S(1095, 15, 'Touffe adulte')], ''),
  ],
  'Sedum': [
    M('bouture', [3, 4, 5, 6, 7, 8, 9], 'Racines en 2 sem', [S(0, 4, 'Bouture de tige'), S(14, 4, 'Racines'), S(45, 7, 'Couvre le pot'), S(90, 10, 'Belle plante', 'vente'), S(180, 15, 'Floraison', 'fleur')], 'Plusieurs boutures par pot.'),
  ],
  'Yucca gigantea': [
    M('bouture', [4, 5, 6, 7], 'Racines en 6 sem', [S(0, 30, 'Tronçon de tige 30 cm'), S(45, 30, 'Racines'), S(90, 40, 'Bourgeons → nouvelles feuilles'), S(240, 60, 'Belle plante', 'vente'), S(1095, 150, 'Adulte')], 'Respecter le sens haut/bas du tronçon (cicatrisant en haut).'),
  ],
  'Strelitzia reginae': [
    M('graine', [3, 4, 5], 'Germination 1–6 mois à 25 °C (gratter, tremper 48 h)', [S(0, 0, 'Semis'), S(60, 1, 'Levée (lente)'), S(180, 10, '2–3 feuilles'), S(540, 30, 'Jeune plant'), S(1095, 70, 'Belle plante', 'vente'), S(1460, 100, '1re floraison (3–5 ans)', 'fleur')], ''),
    M('division', [3, 4, 5], 'Reprise en 2–3 mois', [S(0, 60, 'Division'), S(90, 65, 'Reprise'), S(365, 90, 'Belle plante', 'vente'), S(730, 110, 'Floraison', 'fleur')], ''),
  ],
  'Goeppertia': [
    M('division', [4, 5, 6], 'Reprise en 6 sem (cloche, humidité)', [S(0, 25, 'Division'), S(45, 25, 'Reprise'), S(150, 35, 'Belle plante', 'vente'), S(540, 60, 'Adulte')], 'Pas de bouture possible.'),
  ],
  'Philodendron hederaceum': [
    M('bouture', [3, 4, 5, 6, 7, 8, 9], 'Racines dans l’eau en 2 sem', [S(0, 15, 'Bouture 2 nœuds'), S(14, 15, 'Racines'), S(45, 25, 'Mise en terre'), S(120, 40, 'Belle plante', 'vente'), S(365, 100, 'Adulte')], ''),
  ],
  'Chlorophytum comosum': [
    M('rejet', [3, 4, 5, 6, 7, 8, 9, 10], 'Racines en 1–2 sem', [S(0, 8, 'Bébé (stolon)'), S(10, 8, 'Racines'), S(45, 15, 'Reprise'), S(100, 25, 'Belle plante', 'vente'), S(240, 35, 'Adulte, fait des stolons')], 'Enraciner le bébé sans le couper de la mère : 100 % de réussite.'),
  ],
  'Hedera helix': [
    M('bouture', [3, 4, 5, 6, 9, 10], 'Racines en 3 sem', [S(0, 15, 'Bouture'), S(21, 15, 'Racines'), S(75, 30, 'Reprise'), S(180, 50, 'Belle plante retombante', 'vente'), S(730, 150, 'Adulte')], ''),
  ],
  'Dieffenbachia': [
    M('bouture', [4, 5, 6, 7, 8], 'Racines en 4–5 sem', [S(0, 8, 'Tronçon de tige 5–8 cm couché'), S(35, 8, 'Racines'), S(75, 15, 'Nouvelle pousse'), S(240, 40, 'Belle plante', 'vente'), S(730, 100, 'Adulte')], 'Sève toxique : gants.'),
  ],
  'Dypsis lutescens': [
    M('division', [4, 5, 6], 'Reprise en 2 mois', [S(0, 40, 'Division de touffe'), S(60, 42, 'Reprise'), S(240, 60, 'Belle plante', 'vente'), S(1095, 150, 'Adulte')], ''),
    M('graine', [4, 5, 6, 7], 'Germination 1–3 mois à 28 °C (graines fraîches)', [S(0, 0, 'Semis'), S(60, 2, 'Levée'), S(180, 15, 'Premières palmes'), S(365, 30, 'Jeune plant'), S(730, 60, 'Belle plante (plusieurs graines/pot)', 'vente'), S(1460, 150, 'Adulte')], ''),
  ],
  'Nephrolepis exaltata': [
    M('division', [3, 4, 5, 6], 'Racines en 4 sem', [S(0, 15, 'Plantule sur stolon'), S(30, 15, 'Racines'), S(90, 25, 'Reprise'), S(180, 40, 'Belle plante', 'vente'), S(540, 70, 'Adulte')], ''),
  ],
  'Catharanthus roseus': [
    M('graine', [2, 3, 4], 'Germination 7–15 j à l’obscurité, 25 °C', [S(0, 0, 'Semis'), S(10, 0.5, 'Levée'), S(35, 3, 'Repiquage'), S(70, 12, 'Pincer'), S(90, 20, 'Belle plante', 'vente'), S(100, 25, '1re floraison', 'fleur')], ''),
    M('bouture', [5, 6, 7, 8], 'Racines en 3 sem', [S(0, 8, 'Bouture'), S(21, 8, 'Racines'), S(50, 15, 'Belle plante', 'vente'), S(60, 18, 'Floraison', 'fleur')], ''),
  ],
  'Hoya carnosa': [
    M('bouture', [4, 5, 6, 7, 8], 'Racines en 3–5 sem', [S(0, 15, 'Bouture 2 nœuds'), S(30, 15, 'Racines'), S(120, 22, '1re pousse'), S(365, 40, 'Belle plante', 'vente'), S(1095, 100, '1re floraison (2–3 ans)', 'fleur')], 'Ne jamais couper les anciens éperons floraux.'),
  ],
  'Asplenium nidus': [
    M('spores', [3, 4, 5, 6], 'Prothalles en 6 sem, 1res frondes en 6 mois', [S(0, 0, 'Spores semées (terre stérile, cloche)'), S(45, 0.2, 'Prothalles (mousse verte)'), S(180, 2, '1res frondes'), S(365, 8, 'Repiquage'), S(730, 20, 'Jeune plant'), S(1095, 35, 'Belle plante', 'vente')], 'Difficile : mieux vaut acheter des jeunes plants.'),
  ],
  'Adiantum raddianum': [
    M('division', [3, 4, 5], 'Reprise en 4 sem', [S(0, 15, 'Division'), S(30, 15, 'Reprise'), S(120, 25, 'Belle plante', 'vente'), S(365, 40, 'Adulte')], 'Ne jamais laisser sécher.'),
  ],
  'Platycerium bifurcatum': [
    M('rejet', [4, 5, 6], 'Fixation en 2 mois', [S(0, 8, 'Rejet avec frondes basales'), S(60, 10, 'Fixation'), S(365, 20, 'Jeune plant'), S(730, 35, 'Belle plante', 'vente'), S(1825, 80, 'Adulte')], ''),
  ],
  'Pteris cretica': [
    M('division', [3, 4, 5], 'Reprise en 4 sem', [S(0, 15, 'Division'), S(30, 15, 'Reprise'), S(120, 25, 'Belle plante', 'vente'), S(365, 40, 'Adulte')], 'Se ressème seule par spores dans les pots voisins.'),
  ],
  'Asparagus setaceus': [
    M('graine', [3, 4, 5], 'Germination 3–6 sem à 25 °C', [S(0, 0, 'Semis'), S(30, 2, 'Levée'), S(90, 10, 'Repiquage'), S(180, 25, 'Belle plante', 'vente'), S(540, 60, 'Adulte')], ''),
    M('division', [3, 4, 5], 'Reprise en 4 sem', [S(0, 30, 'Division'), S(30, 30, 'Reprise'), S(90, 40, 'Belle plante', 'vente')], ''),
  ],
  'Pilea peperomioides': [
    M('rejet', [3, 4, 5, 6, 7, 8, 9], 'Racines en 2 sem', [S(0, 5, 'Rejet (bébé)'), S(14, 5, 'Racines'), S(60, 8, 'Reprise'), S(150, 15, 'Belle plante', 'vente'), S(540, 30, 'Adulte')], ''),
  ],
  'Peperomia obtusifolia': [
    M('bouture', [3, 4, 5, 6, 7, 8], 'Racines en 4 sem', [S(0, 8, 'Bouture de tige'), S(28, 8, 'Racines'), S(75, 12, 'Nouvelles feuilles'), S(180, 18, 'Belle plante', 'vente'), S(540, 30, 'Adulte')], ''),
  ],
  'Aglaonema commutatum': [
    M('division', [4, 5, 6, 7, 8], 'Racines en 6 sem', [S(0, 20, 'Division / bouture de tête'), S(45, 20, 'Racines'), S(120, 28, 'Nouvelle feuille'), S(300, 40, 'Belle plante', 'vente'), S(730, 70, 'Adulte')], ''),
  ],
  'Dracaena marginata': [
    M('bouture', [4, 5, 6, 7, 8], 'Racines en 5 sem', [S(0, 25, 'Bouture de tête'), S(35, 25, 'Racines'), S(90, 32, 'Reprise'), S(300, 50, 'Belle plante', 'vente'), S(1095, 150, 'Adulte')], 'Le tronc restant repart en 2–3 têtes.'),
  ],
  'Ficus benjamina': [
    M('bouture', [4, 5, 6, 7], 'Racines en 5 sem', [S(0, 15, 'Bouture semi-aoûtée'), S(35, 15, 'Racines'), S(90, 25, 'Reprise'), S(300, 50, 'Belle plante', 'vente'), S(1095, 150, 'Adulte')], ''),
  ],
  'Ficus lyrata': [
    M('bouture', [4, 5, 6, 7], 'Racines en 5–8 sem', [S(0, 25, 'Bouture 1–2 feuilles'), S(45, 25, 'Racines'), S(120, 32, '1re nouvelle feuille'), S(365, 60, 'Belle plante', 'vente'), S(1095, 150, 'Adulte')], 'Le marcottage aérien marche aussi très bien.'),
  ],
  'Schefflera arboricola': [
    M('bouture', [4, 5, 6, 7, 8], 'Racines en 5 sem', [S(0, 15, 'Bouture'), S(35, 15, 'Racines'), S(90, 25, 'Reprise'), S(270, 50, 'Belle plante', 'vente'), S(1095, 150, 'Adulte')], ''),
  ],
  'Fittonia albivenis': [
    M('bouture', [3, 4, 5, 6, 7, 8, 9], 'Racines en 2 sem (cloche)', [S(0, 6, 'Bouture'), S(14, 6, 'Racines'), S(45, 9, 'Pincée'), S(90, 12, 'Belle plante', 'vente'), S(240, 15, 'Adulte')], ''),
  ],
  'Tradescantia zebrina': [
    M('bouture', [3, 4, 5, 6, 7, 8, 9, 10], 'Racines en 7 j', [S(0, 10, 'Bouture'), S(7, 10, 'Racines'), S(30, 15, 'Reprise'), S(60, 25, 'Belle plante', 'vente'), S(180, 50, 'Adulte retombante')], ''),
  ],
  'Alocasia × amazonica': [
    M('division', [4, 5, 6], 'Reprise en 6 sem', [S(0, 30, 'Division'), S(45, 30, 'Reprise'), S(180, 45, 'Belle plante', 'vente'), S(540, 70, 'Adulte')], ''),
    M('rejet', [4, 5, 6, 7], '1re pousse en 4–8 sem', [S(0, 0, 'Bulbille posée (sphaigne, cloche)'), S(45, 2, '1re pousse'), S(120, 10, '1re vraie feuille'), S(300, 25, 'Jeune plant'), S(540, 45, 'Belle plante', 'vente')], 'Les bulbilles se trouvent au rempotage.'),
  ],
  'Dracaena sanderiana': [
    M('bouture', [3, 4, 5, 6, 7, 8, 9], 'Racines dans l’eau en 3 sem', [S(0, 15, 'Tronçon de tige'), S(21, 15, 'Racines'), S(60, 18, 'Bourgeons latéraux'), S(150, 25, 'Belle plante', 'vente'), S(730, 60, 'Adulte')], ''),
  ],
  'Ficus microcarpa': [
    M('bouture', [4, 5, 6, 7], 'Racines en 5 sem', [S(0, 15, 'Bouture'), S(35, 15, 'Racines'), S(120, 22, 'Reprise'), S(365, 30, 'Jeune plant'), S(1095, 40, 'Bonsaï formé', 'vente')], 'Pas de racine « ginseng » avec la bouture.'),
    M('graine', [4, 5, 6], 'Germination 2–4 sem à 25 °C', [S(0, 0, 'Semis'), S(21, 0.5, 'Levée'), S(90, 3, 'Repiquage'), S(365, 12, 'La racine grossit'), S(1095, 25, 'Racine ginseng formée', 'vente')], 'C’est le semis qui donne la grosse racine.'),
  ],
  'Adenium obesum': [
    M('graine', [4, 5, 6, 7], 'Germination 3–7 j à 28 °C (graines fraîches)', [S(0, 0, 'Semis'), S(5, 1, 'Levée'), S(30, 4, 'Caudex visible : repiquage'), S(120, 10, 'Jeune plant'), S(270, 15, 'Belle plante', 'vente'), S(365, 20, '1re floraison (10–18 mois)', 'fleur')], 'Le semis donne le beau caudex (base renflée).'),
    M('bouture', [5, 6, 7, 8], 'Racines en 4–6 sem', [S(0, 15, 'Bouture séchée'), S(40, 15, 'Racines'), S(120, 20, 'Belle plante', 'vente'), S(180, 22, 'Floraison', 'fleur')], 'Fleurit plus vite, mais pas de caudex.'),
  ],
  'Euphorbia pulcherrima': [
    M('bouture', [5, 6, 7], 'Racines en 3–4 sem', [S(0, 10, 'Bouture (latex rincé)'), S(28, 10, 'Racines'), S(60, 15, 'Pincer'), S(150, 30, 'Jeune plant'), S(210, 40, 'Bractées rouges (décembre)', 'vente')], 'Dès octobre : 14 h de nuit totale chaque jour pendant 8 sem.'),
  ],
  'Hydrangea macrophylla': [
    M('bouture', [5, 6, 7, 10, 11], 'Racines en 3 sem', [S(0, 10, 'Bouture 2 paires de feuilles'), S(21, 10, 'Racines'), S(75, 18, 'Reprise'), S(300, 35, 'Belle plante', 'vente'), S(365, 40, '1re floraison', 'fleur'), S(1095, 100, 'Adulte')], ''),
  ],
  'Rhododendron simsii': [
    M('bouture', [5, 6, 7], 'Racines en 6–10 sem', [S(0, 8, 'Bouture semi-aoûtée'), S(60, 8, 'Racines'), S(180, 12, 'Reprise'), S(540, 25, 'Belle plante', 'vente'), S(600, 30, '1re floraison', 'fleur')], 'Terre de bruyère, eau de pluie.'),
  ],
  'Mandevilla sanderi': [
    M('bouture', [4, 5, 6, 7], 'Racines en 5 sem à 25 °C', [S(0, 12, 'Bouture'), S(35, 12, 'Racines'), S(90, 25, 'Reprise'), S(180, 50, 'Belle plante', 'vente'), S(240, 60, 'Floraison', 'fleur'), S(730, 150, 'Adulte')], ''),
  ],
  'Citrus × limon': [
    M('bouture', [4, 5, 6], 'Racines en 6–8 sem', [S(0, 15, 'Bouture semi-aoûtée'), S(60, 15, 'Racines'), S(150, 25, 'Reprise'), S(540, 50, 'Belle plante', 'vente'), S(730, 70, '1res fleurs', 'fleur'), S(1460, 150, 'Adulte')], 'Fruits identiques à la plante mère.'),
    M('graine', [3, 4, 5, 6], 'Germination 2–4 sem', [S(0, 0, 'Semis (pépin frais)'), S(21, 1, 'Levée'), S(90, 8, 'Repiquage'), S(365, 30, 'Jeune plant'), S(730, 60, 'Porte-greffe prêt', 'vente'), S(2555, 200, '1res fleurs sans greffe (5–7 ans)', 'fleur')], 'Non conforme à la mère : à greffer.'),
  ],
  'Citrus × aurantium': [
    M('graine', [3, 4, 5, 6], 'Germination 2–4 sem', [S(0, 0, 'Semis (pépin frais)'), S(21, 1, 'Levée'), S(90, 10, 'Repiquage'), S(365, 35, 'Jeune plant'), S(730, 70, 'Belle plante / porte-greffe', 'vente'), S(2190, 200, '1re floraison (5–6 ans)', 'fleur')], 'Porte-greffe classique des agrumes en Tunisie.'),
  ],
  'Aloysia citrodora': [
    M('bouture', [4, 5, 6, 9], 'Racines en 3–4 sem', [S(0, 12, 'Bouture'), S(28, 12, 'Racines'), S(75, 25, 'Pincée'), S(180, 50, 'Belle plante', 'vente'), S(365, 100, 'Adulte')], ''),
  ],
  'Thymus vulgaris': [
    M('graine', [3, 4, 9, 10], 'Germination 10–20 j', [S(0, 0, 'Semis'), S(14, 0.5, 'Levée'), S(45, 3, 'Repiquage'), S(100, 8, 'Jeune plant'), S(150, 15, 'Belle plante', 'vente'), S(365, 25, 'Floraison', 'fleur')], ''),
    M('bouture', [4, 5, 9, 10], 'Racines en 4 sem', [S(0, 8, 'Bouture'), S(30, 8, 'Racines'), S(90, 15, 'Belle plante', 'vente')], ''),
  ],
  'Cordyline fruticosa': [
    M('bouture', [4, 5, 6, 7, 8], 'Racines en 5 sem à 25 °C', [S(0, 8, 'Tronçon de tige 5–8 cm'), S(35, 8, 'Racines'), S(75, 15, 'Nouvelle pousse'), S(240, 35, 'Belle plante', 'vente'), S(730, 100, 'Adulte')], 'La bouture de tête (20 cm) donne une plante vendable plus vite.'),
  ],
  // ---------- Fleurs annuelles (semis) ----------
  'Zinnia elegans': [M('graine', [3, 4, 5, 6], 'Germination 4–7 j à 21–25 °C', [S(0, 0, 'Semis'), S(5, 1, 'Levée'), S(21, 5, 'Repiquage'), S(40, 15, 'Pincer'), S(55, 30, 'Belle plante (boutons)', 'vente'), S(65, 40, '1re floraison', 'fleur'), S(100, 60, 'Adulte')], 'N’aime pas un repiquage tardif.')],
  'Cosmos bipinnatus': [M('graine', [3, 4, 5, 6], 'Germination 5–10 j', [S(0, 0, 'Semis'), S(7, 1, 'Levée'), S(25, 8, 'Repiquage'), S(50, 30, 'Pincer'), S(70, 60, 'Belle plante', 'vente'), S(80, 80, '1re floraison', 'fleur'), S(110, 100, 'Adulte')], '')],
  'Tagetes patula': [M('graine', [3, 4, 5, 6], 'Germination 5–7 j', [S(0, 0, 'Semis'), S(6, 1, 'Levée'), S(21, 5, 'Repiquage'), S(45, 15, 'Belle plante', 'vente'), S(55, 20, '1re floraison', 'fleur'), S(90, 30, 'Adulte')], 'Très rentable : rapide et facile.')],
  'Helianthus annuus': [M('graine', [3, 4, 5, 6], 'Germination 6–10 j', [S(0, 0, 'Semis'), S(7, 3, 'Levée (cotylédons)'), S(21, 10, 'Mise en pot'), S(40, 30, 'Jeune plant'), S(55, 50, 'Belle plante (bouton)', 'vente'), S(70, 70, '1re floraison', 'fleur')], 'Semer directement en godet.')],
  'Celosia argentea': [M('graine', [3, 4, 5, 6], 'Germination 7–14 j à 25 °C', [S(0, 0, 'Semis'), S(8, 0.5, 'Levée'), S(30, 4, 'Repiquage'), S(60, 15, 'Jeune plant'), S(75, 25, 'Belle plante', 'vente'), S(85, 35, 'Floraison', 'fleur')], '')],
  'Gomphrena globosa': [M('graine', [3, 4, 5], 'Germination 10–14 j à 25 °C (tremper 24 h)', [S(0, 0, 'Semis'), S(12, 0.5, 'Levée'), S(35, 4, 'Repiquage'), S(65, 15, 'Jeune plant'), S(80, 25, 'Belle plante', 'vente'), S(90, 35, 'Floraison', 'fleur')], '')],
  'Impatiens walleriana': [
    M('graine', [1, 2, 3, 9], 'Germination 10–15 j à la lumière, 22 °C', [S(0, 0, 'Semis en surface'), S(12, 0.3, 'Levée'), S(40, 3, 'Repiquage'), S(70, 10, 'Jeune plant'), S(90, 18, 'Belle plante', 'vente'), S(95, 20, 'Floraison', 'fleur')], ''),
    M('bouture', [4, 5, 6, 7, 8, 9], 'Racines dans l’eau en 7–10 j', [S(0, 8, 'Bouture'), S(10, 8, 'Racines'), S(30, 14, 'Belle plante', 'vente'), S(35, 15, 'Floraison', 'fleur')], ''),
  ],
  'Calendula officinalis': [M('graine', [2, 3, 9, 10, 11], 'Germination 7–10 j', [S(0, 0, 'Semis'), S(8, 1, 'Levée'), S(25, 6, 'Repiquage'), S(50, 20, 'Belle plante', 'vente'), S(60, 30, '1re floraison', 'fleur'), S(90, 45, 'Adulte')], 'Parfait pour l’hiver tunisien.')],
  'Viola × wittrockiana': [M('graine', [8, 9, 10], 'Germination 10–14 j à l’obscurité, 18 °C', [S(0, 0, 'Semis'), S(12, 0.5, 'Levée'), S(35, 3, 'Repiquage'), S(70, 8, 'Jeune plant'), S(100, 12, 'Belle plante', 'vente'), S(110, 15, 'Floraison', 'fleur')], 'Semer au frais (fin d’été) pour vendre en hiver.')],
  'Antirrhinum majus': [M('graine', [1, 2, 3, 9, 10], 'Germination 10–14 j à la lumière', [S(0, 0, 'Semis en surface'), S(12, 0.5, 'Levée'), S(40, 4, 'Repiquage'), S(80, 15, 'Pincer'), S(110, 30, 'Belle plante', 'vente'), S(120, 40, 'Floraison', 'fleur')], '')],
  'Lobularia maritima': [M('graine', [2, 3, 4, 9, 10, 11], 'Germination 5–10 j', [S(0, 0, 'Semis'), S(6, 0.5, 'Levée'), S(25, 3, 'Repiquage (en touffe)'), S(45, 8, 'Belle plante', 'vente'), S(50, 10, 'Floraison', 'fleur')], 'Semer 5–6 graines par godet.')],
  'Lathyrus odoratus': [M('graine', [2, 10, 11], 'Germination 10–15 j (tremper 24 h)', [S(0, 0, 'Semis'), S(12, 3, 'Levée'), S(30, 10, 'Pincer à 4 paires de feuilles'), S(75, 50, 'Tuteurage'), S(110, 100, 'Belle plante (tuteurée)', 'vente'), S(130, 150, 'Floraison', 'fleur')], 'En Tunisie : semer en automne pour fleurir au printemps.')],
  'Tropaeolum majus': [M('graine', [3, 4, 5, 9, 10], 'Germination 7–14 j', [S(0, 0, 'Semis (2 cm de profondeur)'), S(10, 3, 'Levée'), S(25, 8, 'Mise en pot'), S(45, 20, 'Belle plante', 'vente'), S(55, 25, 'Floraison', 'fleur')], 'Terre pauvre = plus de fleurs.')],
  'Matthiola incana': [M('graine', [8, 9, 10], 'Germination 7–14 j', [S(0, 0, 'Semis'), S(8, 0.5, 'Levée'), S(30, 4, 'Repiquage'), S(70, 20, 'Jeune plant'), S(100, 35, 'Belle plante', 'vente'), S(110, 45, 'Floraison', 'fleur')], '')],
  'Centaurea cyanus': [M('graine', [2, 3, 9, 10, 11], 'Germination 7–14 j', [S(0, 0, 'Semis'), S(10, 1, 'Levée'), S(30, 6, 'Repiquage'), S(60, 25, 'Jeune plant'), S(80, 45, 'Belle plante', 'vente'), S(90, 60, 'Floraison', 'fleur')], '')],
  'Lobelia erinus': [M('graine', [1, 2, 3, 9], 'Germination 14–21 j à la lumière', [S(0, 0, 'Semis en surface'), S(16, 0.2, 'Levée'), S(45, 2, 'Repiquage (en touffe)'), S(80, 6, 'Jeune plant'), S(100, 10, 'Belle plante', 'vente'), S(110, 12, 'Floraison', 'fleur')], '')],
};

export const growthOf = (p) => (p ? GROWTH[p.latin_name] || null : null);

// Durée lisible : 10 j · 6 sem · 8 mois · 2,5 ans
export function fmtDays(d) {
  if (d === 0) return 'Départ';
  if (d < 21) return `${d} j`;
  if (d < 90) return `${Math.round(d / 7)} sem`;
  if (d < 730) return `${Math.round(d / 30.4)} mois`;
  return `${String(Math.round((d / 365) * 10) / 10).replace('.', ',')} ans`;
}

export const fmtCm = (cm) => `${String(cm).replace('.', ',')} cm`;

// Méthodes possibles ce mois-ci
export const methodsNow = (p, month = new Date().getMonth() + 1) =>
  (growthOf(p) || []).filter((m) => m.months.includes(month));
