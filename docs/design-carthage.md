# FIORA : charte « Carthage »

État : **validée le 2026-12-20**. Appliquée partie par partie (voir la fin du document).

- Page d'exemple : `docs/design-carthage.html` (à ouvrir dans un navigateur ; boutons « Mode sombre » et « العربية » en haut)
- Variables CSS et motifs : `client/src/carthage.css`

## L'idée

Un mur blanc, une porte bleue, une bordure de mosaïque. Beaucoup de blanc, et deux signes qu'on retient :

1. **La porte** : la photo principale se voit par un arc outrepassé, dans une porte bleue cloutée. Une seule par page.
2. **Les tesselles** : les petits carrés des mosaïques. Ils forment la bordure, et servent aussi à mesurer (difficulté, mois de saison, chargement).

Les photos de plantes restent la chose la plus colorée de chaque page.

## Verdure (ajoutée le 2026-12-20)

Le jardin tunisien se mêle au bleu : le bleu reste celui des actions, le vert habille les bandes et les décors.

| Nom | Clair | Sombre | Rôle |
|---|---|---|---|
| Vert figuier | `#2f6b45` | `#8fd0a3` | Chiffres des étapes, feuillage |
| Vert olivier profond | `#173d2a` | `#0d2618` | Barre d'annonces, pied de page |
| Voile vert | `#e6f0e8` | `#16301f` | Bande « Comment ça marche » |

Motifs : `--m-rameau` (branche d'olivier posée sur la grande photo), `--m-brin` (petite pousse devant les titres de l'accueil), `--m-feuillage` (feuilles éparses à 6 ou 7 % d'opacité).

## Animations

- Chaque page arrive en douceur (0,6 s, glisse de 16 px).
- Les photos apparaissent quand on descend (Chrome, Edge, Safari récents ; ailleurs elles sont simplement affichées).
- La grande photo de l'accueil s'approche lentement ; la branche d'olivier bouge avec la brise.
- Au survol, une photo se soulève ; les fenêtres montent depuis le bas.
- Tout est coupé si l'appareil demande moins de mouvement.

## Couleurs

| Nom | Clair | Sombre | Rôle |
|---|---|---|---|
| Bleu Sidi Bou Saïd | `#175796` | `#2c72b8` (boutons), `#93c3f0` (liens) | Boutons, liens |
| Bleu nuit | `#0f2f52` | `#f6f3ea` (titres) | Titres, pied de page |
| Blanc chaux | `#fcfdfb` | `#0b1826` | Fond |
| Sable | `#f0e5d0` | `#172c42` | Bandes, encadrement de la porte |
| Terre cuite | `#a3461f` | `#ee9c79` | « Dernière pièce », à éviter |
| Vert olive | `#5c6a2c` | `#bccb83` | Disponible, facile, conseils |
| Rose bougainvillier | `#b02469` | `#f58fbb` | Favoris, cadeaux, saison |
| Jaune émail | `#e2a634` | `#e2a634` | Motifs seulement, jamais du texte |

Une couleur garde toujours le même sens. Le rouge (`#a82a22`) sert aux erreurs et à « toxique ».
Tous les textes ont un contraste d'au moins 5:1 (minimum conseillé : 4,5), les bords de champs au moins 3:1.

## Typographie

- **Titres : El Messiri**, la seule police web. Elle dessine le français et l'arabe dans le même esprit.
- **Texte : la police de l'appareil** (Segoe UI, Roboto, San Francisco). Rien à télécharger, arabe bien dessiné partout.
- Texte à 16 px, jamais moins de 14 px sauf les initiales des mois (12 px). Pas de mots tout en majuscules.

## Espacements, rayons, ombres

- Espacements : 4, 8, 12, 16, 24, 32, 48 px, puis 56 à 104 px entre deux parties.
- Rayons : 3 px pour les photos (un carreau a des angles vifs), 5 px pour boutons et champs, 8 px pour les grands blocs, arrondi complet pour les filtres.
- Ombres : seulement pour ce qui flotte (porte, fiche, fenêtre). Les cartes de produits n'ont ni cadre ni ombre.

## Motifs

| Motif | Classe | Où | Limite |
|---|---|---|---|
| Porte cloutée | `m-porte` | Photo principale | 1 par page |
| Tresse de mosaïque | `m-tresse` | Sous l'en-tête d'accueil, avant le pied de page | 2 par page |
| Ligne de tesselles | `m-tesselles` | Sous la navigation | Fine, 8 px |
| Carreau de Nabeul | `m-carreaux`, `m-coin` | État vide, coin des « coups de cœur » | Petites surfaces |
| Moucharabieh | `m-moucharabieh` | Fond de l'accueil | 7 % d'opacité |
| Mesures | `m-mesure` | Difficulté, arrosage | Toujours avec le mot à côté |

Tous les motifs sont dessinés en SVG dans le CSS : aucun fichier image, aucune dépendance.

## Admin et Coûts

Mêmes couleurs, boutons et pastilles, mais aucun motif à part la ligne sous la navigation. Chiffres alignés à droite, de même largeur.

## Accessibilité

- Contour rose de 3 px sur l'élément actif au clavier.
- Boutons et champs de 48 px de haut, icônes cliquables de 44 px.
- Une couleur est toujours accompagnée d'un mot.
- Animations coupées si l'appareil demande moins de mouvement.

## Application, après validation

Une partie par commit, avec captures et accord avant la suivante : éléments communs, accueil et boutique, Composer, Cadeaux, dictionnaire, compte, admin et coûts.
Logique, adresses, données et textes ne changent pas. Le logo reste le même.
