# Refactor de FIORA : architecture et phases

*   **Auteur :** Elyes Béjaoui
*   **Statut :** Partiel. Fait le 2026-12-20 : B1, S1 à S9, F1 à F3 et `npm test`. Non commencé : le rangement (phases 2 à 7).
*   **Écarts avec le plan :** S7 n'efface le mot de passe que si Google rend le compte admin (aucun effet pour les clients) ; le test vérifie des cas précis au lieu d'enregistrer toutes les réponses ; `asyncRoute` est dans `server/src/util.js`.
*   **Date :** 2026-12-20
*   **Branche :** `refactor/architecture` (jamais `main`)

--------------------------------------------------------------------------------

## Résumé

FIORA est une boutique de plantes : un serveur Express (`server/`), une application React (`client/`)
et une base SQLite, locale ou en ligne (Turso), déployée sur Vercel. Le site fonctionne au quotidien, mais il
contient des failles, quelques fichiers mélangent plusieurs rôles, et aucun test automatique ne signale une
régression. Ce plan range le code en huit petites phases (0 à 7). Les pages, les adresses et les prix restent
les mêmes ; seules changent les corrections listées plus bas, que tu peux accepter ou refuser.

Rôles : Elyes (« tu ») décide et valide chaque phase ; Claude (« je ») écrit le code. Les noms ponytail, feature-dev,
frontend-design, `/code-review` et `/commit` désignent des plugins de Claude Code. Pour installer et lancer le projet,
voir `README.md`.

Vocabulaire :

*   **Pack** : plusieurs plantes vendues à prix fixe. **Coupe** : un pack dont toutes les plantes sont dans un même pot.
*   **Vente directe** : vente faite hors du site et saisie par l'admin. **Caisse** : recettes et dépenses.
*   **Base locale** : `server/data/fiora.db`. **Base en ligne** : Turso, celle des clients.
*   **Version de données** : numéro enregistré dans la base (19 aujourd'hui). Chaque étape de `migrate.js` l'augmente et n'est jamais rejouée. Seules certaines étapes ont un fichier de données `seed-data-vN.js` ; `seed-data.js` est le stock de départ.
*   **Commit** : lot de modifications enregistré, annulable avec `git revert`. **Build** : fabrication du site à mettre en ligne. **Transaction** : écritures enregistrées toutes ensemble ou pas du tout. **Vercel Blob** : stockage en ligne des photos.
*   **Signature de mise à jour** : empreinte du texte de `schema.sql`, `migrate.js` et `seed*.js`, enregistrée dans la table `settings`. Sur Turso, au démarrage, si elle n'a pas changé, les vérifications de mise à jour sont sautées.

## Le problème

Constats faits en lisant tout le code. Ceux marqués **[vérifié]** ont été reproduits sur une copie de
la base, jamais sur `server/data/fiora.db`. Les autres viennent de la seule lecture du code.

### Organisation

| Constat | Où |
| --- | --- |
| Fichiers trop gros | `client/src/pages/Costs.jsx` (1435 lignes, 11 onglets et fenêtres), `styles.css` (1868), `server/src/routes/admin.js` (520), `server/src/migrate.js` (497), `Publications.jsx` (525), `Composer.jsx` (480) |
| Routes, SQL et calculs mélangés | `routes/admin.js` (`/overview`, `/sales`, `/orders/manual`), `routes/public.js` (`/orders`), `auth.js` (mots de passe, sessions et routes) |
| Pages qui s'importent entre elles | `Product` et `Search` importent `Shop` ; `Home`, `Composer` et `Costs` importent `ShareView` ; `SiteHeader` et `AskPlant` importent `Home` |
| 10 fichiers `seed-data*.js` à plat | Ce ne sont pas des doublons : chacun contient les données d'une mise à jour de la base. Le défaut est le rangement, plus un ordre de fonctions mélangé dans `migrate.js` |
| Répétitions | arrondi (4 copies), lecture d'un réglage (3), listes de statuts, tableau des périodes (2), création/modification plantes et pots, `groupPots`/`groupPlants`, lecture de `localStorage` (9), lien WhatsApp (4), `isLocal` (3), formule de coût recopiée 3 fois dans le client |
| Code mort | `client/_t.mjs`, `pages/Orders.jsx`, `ShareCompo` dans `ShareView.jsx`, 76 traductions sur 588, environ 125 classes CSS, l'export `SUCC_TYPES` de `seed-data-v19.js` |
| Aucun test, aucun outil de contrôle du code | tout le dépôt |

### Bugs et sécurité (existaient avant ce travail)

B : base ; S : sécurité ; F : fonctionnement.

| Nº | Constat | Gravité |
| --- | --- | --- |
| B1 | **[vérifié]** Une base neuve ne peut plus être créée : les colonnes `shape` et `best_for` des pots manquent dans `schema.sql`. `npm run reset-db` effacerait la base **puis** planterait. | Haute |
| S1 | **[vérifié]** S'inscrire avec un email de `ADMIN_EMAILS` donne le rôle admin, sans vérifier que la personne possède cet email. | Haute |
| S2 | **[vérifié, prestataire simulé]** Une commande sans référence de paiement accepte n'importe quelle référence donnée dans l'adresse : un ancien paiement peut marquer une autre commande « Payé ». | Haute si Flouci ou Konnect est activé |
| S3 | **[vérifié]** Ouvrir l'adresse de retour de paiement remet une commande payée en main propre à « À payer ». | Moyenne |
| S4 | **[vérifié]** Un nom envoyé sous forme de nombre à `POST /api/orders` provoque une erreur non gérée qui arrête le serveur. | Haute |
| S5 | **[vérifié]** Tes coûts d'achat sont envoyés aux clients : réponse de `POST /api/orders`, `/api/auth/my-orders`, et `cost_parts` et `extra_cost` des packs dans `/api/catalog`. | Haute (confidentiel) |
| S6 | **[vérifié]** Un fichier `.html` déclaré comme image est accepté puis servi comme page web (hors Vercel Blob). | Moyenne |
| S7 | Se connecter avec Google garde le mot de passe d'un compte créé avant avec le même email, peut-être par quelqu'un d'autre. | Moyenne |
| S8 | `sw.js` garde sur l'appareil les réponses privées (`/api/auth/*`, commandes), même après déconnexion. | Moyenne |
| S9 | L'inscription n'a pas de limite d'essais ; les réglages sont enregistrés en partie si une valeur est refusée. | Faible |
| F1 | **[vérifié]** Les avis avec photo sont refusés quand les photos sont sur Vercel Blob (adresse `https://`). L'accueil ignore aussi ces photos dans « Nos vraies plantes ». | Moyenne |
| F2 | 18 textes de la boutique ne sont pas traduits en arabe (« Filtrer », « Favoris », « Modèle de pot »…), et quelques textes sont écrits sans `t()`. | Faible |
| F3 | Le coût affiché dans « vente directe » oublie l'emballage et la main-d'œuvre ; le serveur, lui, enregistre le bon coût. | Faible |

## Objectifs

1. Chaque dossier a un seul rôle ; aucune page n'importe une autre page.
2. Les calculs métier sortent des routes. Aucun fichier de code ne dépasse environ 400 lignes, sauf les données, le CSS, les dessins 3D, les textes, `vendor/` et l'historique des mises à jour de la base.
3. Une commande, `npm test`, vérifie que les réponses de l'API n'ont pas changé, hors corrections acceptées.
4. Mêmes pages, mêmes adresses, mêmes routes `/api`, même déploiement, même base, hors corrections acceptées.

## Hors périmètre

*   Nouveau design, nouvelle fonctionnalité, TypeScript, changement de framework.
*   Découpage des fichiers déjà sous 400 lignes et lisibles (`Product`, `Shop`, `Cart`, `AdminForms`, `routes/public.js`, `orders.js`…).
*   Réécriture des dessins 3D (`plants3d.js`) et des contenus (`gifts.js`, `growth.js`) : gros, mais cohérents.
*   Fusion ou modification des données des mises à jour de la base.

## Décisions à prendre par Elyes

1. **Failles S1 à S9 (phase 1).** Les corriger change quelques réponses du serveur, donc fait exception à l'objectif 4. Une seule se voit pour un client honnête, **S7** : une personne inscrite avec un mot de passe, qui se connecte ensuite avec Google, perd ce mot de passe et doit se reconnecter sur ses autres appareils. Recommandé : oui. Tu peux refuser chaque correction séparément, sauf S1 et S7 qui vont ensemble.
2. **Petits défauts F1 à F3.** Même question, sans urgence. Recommandé : oui.
3. **Outil de comparaison des pages.** `playwright-core` pilote le Chrome ou Edge déjà installé. Il serait installé **hors du projet**, dans un dossier temporaire : rien dans `package.json`, rien sur Vercel. Recommandé : oui. Sinon, je vérifie que le build passe et tu contrôles les pages à la main à chaque phase qui touche le client.

4. **Où s'arrêter.** Les phases 0 et 1 apportent l'essentiel de la sécurité ; les phases 2 à 6 apportent la propreté du code. Tu peux arrêter après n'importe quelle phase. Recommandé : aller au bout, car c'est ta demande.

La correction de B1 n'est pas une option : les tests ont besoin de créer une base neuve. Elle ne change pas la structure
d'une base existante, mais modifie `schema.sql`, donc relance une fois les vérifications en ligne (voir « Pièges connus »).

## Parcours à préserver

### Parcours 1 : un client commande

*   **Étant donné** un visiteur en français ou en arabe
*   **Quand** il ouvre `/boutique`, puis `/c/:plante/:pot`, ajoute au panier et commande
*   **Alors** les textes, prix et stocks sont les mêmes qu'avant (sauf les traductions ajoutées par F2), et `/commande/:id?k=…` affiche sa commande

### Parcours 2 : un lien partagé

*   **Étant donné** un lien `/c/…`, `/pack/…` ou `/dictionnaire/…`
*   **Quand** Facebook ou WhatsApp le lit
*   **Alors** le HTML contient le même titre, la même description et la même image

### Parcours 3 : mise en ligne

*   **Étant donné** la base Turso actuelle, en version de données 19
*   **Quand** la branche est déployée
*   **Alors** les données ne changent pas, sauf deux règles de remplissage qui existent déjà (voir « Pièges connus »)

## Architecture cible

```text
Navigateur ──> client/src/App.jsx ──> pages/
                                        ├─> components/   affichage partagé
                                        ├─> state/        compte, panier, favoris
                                        ├─> lib/          api, traduction, formats, calculs purs
                                        └─> three/        dessins 3D

/api/* ──> server/src/app.js ──> routes/    lit la requête, vérifie, répond
                                    └─> services/   règles métier + SQL
                                            └─> db.js   connexion
démarrage ──> migrate.js, seed.js   créent et mettent à jour la base
                  ├─> migration-data/   leurs données
                  ├─> services/         syncStock (étape v16) et réglages par défaut
                  └─> lib/              liste des colonnes
```

### Serveur

```text
server/src/
  index.js  app.js  db.js  schema.sql  migrate.js  seed.js  push-turso.js   ← ne changent pas de place
  auth.js  uploads.js    middlewares Express : session, droits, réception des photos
  routes/                public.js  auth.js  business.js  finance.js  facebook.js
  routes/admin/          index.js  catalog.js  orders.js  stats.js  users.js  settings.js
  services/              accounts.js  orders.js  payments.js  pricing.js  sales.js
                         settings.js  mailer.js  photos.js  share-meta.js
  lib/                   util.js (arrondi, erreurs, adresse du site)  columns.js (colonnes modifiables)
  migration-data/        v01.js (stock de départ), puis un fichier par seed-data-vN.js
```

| Couche | Fait | Ne fait pas |
| --- | --- | --- |
| `routes/` | lit et vérifie la requête, choisit le code HTTP et les champs publics | calcul de prix, de stock ou de ventes |
| `services/` | règles métier et leur SQL ; reçoit `db` et des valeurs simples (`baseUrl`, `userAgent`) | ne connaît ni `req` ni `res` |
| `lib/` | petites fonctions et listes, sans base ni réseau | — |
| `migrate.js`, `seed.js` | créent et font évoluer la base au démarrage | ne sont jamais importés par une route |

Une route dont le travail est une seule requête SQL simple la garde chez elle : pas de fichier qui ne
ferait que transmettre l'appel.

### Client

```text
client/src/
  main.jsx  App.jsx
  pages/       une page = un fichier ; un dossier pour costs/, publications/ et composer/
  components/  morceaux utilisés par les pages
  state/       auth.jsx  cart.js  favorites.js
  lib/         api.js  i18n.js  i18n-ar.js  format.js  labels.js  catalog.js  cost.js  links.js  storage.js
  content/     gifts.js  growth.js  postCaptions.js
  three/       les cinq fichiers 3D actuels
  styles/      index.css et quelques morceaux, importés dans l'ordre actuel
  vendor/      inchangé
```

### Conventions

*   Fichiers : composants en `PascalCase.jsx`, le reste en `camelCase.js` côté client (sauf `i18n-ar.js`, nom gardé) et `kebab-case.js` côté serveur.
*   Code en anglais, commentaires et textes en français, comme aujourd'hui.
*   Un commentaire explique *pourquoi*, pas *quoi*.
*   Côté boutique, tout texte visible passe par `t()`. L'administration reste en français.
*   `components/`, `state/` et `lib/` n'importent jamais `pages/`. Une page n'importe jamais une autre page.

## Pièges connus

| Piège | Ce que fait le plan |
| --- | --- |
| Vercel peut créer une version d'essai pour chaque branche envoyée sur GitHub. Si les variables de production y sont actives, cette version écrit dans la base en ligne, envoie de vrais emails et utilise les vraies photos. | Rien n'est envoyé sur GitHub sans ton accord. Avant le premier envoi, tu limites dans Vercel **toutes** les variables à « Production » (Turso, Blob, SMTP, Facebook, paiement), ou tu désactives les versions d'essai. |
| `prepareDb` (`app.js`) calcule la signature de mise à jour avec les fichiers de **son propre dossier**. Un fichier déplacé ailleurs en sortirait, et les futures mises à jour ne partiraient plus sur Turso. | La phase 6 déplace les fichiers de données et adapte le calcul dans le même commit, avec un test. Dès la phase 5, la liste des colonnes sort de la signature : accepté, car elle ne modifie pas la base. |
| Modifier `schema.sql`, `migrate.js` ou un `seed*.js` relance les vérifications sur Turso au déploiement suivant. Les étapes déjà faites ne sont pas rejouées, mais deux règles repassent : un lien Facebook ou Instagram vide est remis, et une plante connue **sans emplacement** reçoit l'emplacement **et les tailles** conseillés, même si tu avais saisi d'autres tailles. | Ce comportement existe déjà. Avant le premier déploiement, tu lances sur Turso la requête de lecture donnée en phase 0 ; si elle trouve des plantes, on leur met un emplacement avant. |
| Ces vérifications font beaucoup d'allers-retours avec Turso, et Vercel coupe à 30 s. Coupées, elles recommencent au démarrage suivant. | Elles passent déjà ainsi aujourd'hui. Si le site ne répond plus après un déploiement : revenir au déploiement précédent dans Vercel. |
| Chaque mise à jour enregistre ses données et son numéro de version **dans la même transaction** (la v16 baisse ensuite le stock à part). Les séparer pourrait, après une coupure, enregistrer deux fois la vente de la v16. | Le code de chaque étape est déplacé sans être réécrit. |
| `db.js` et `app.js` calculent des chemins depuis leur dossier. Les déplacer créerait une base vide ailleurs. | Ils ne bougent pas. |
| Vercel n'embarque que `server/src/**` et `client/dist/index.html`. | Tout le code serveur reste sous `server/src/`. |
| `npm run dev` modifie la base locale. Si `TURSO_DATABASE_URL` est rempli dans `server/.env`, il travaille directement sur la base en ligne. | Phase 0 : variable `FIORA_DATA_DIR`. Quand elle existe, Turso est ignoré ; sur Vercel, elle est refusée avec une erreur. Les vérifications pointent aussi `DOTENV_CONFIG_PATH` vers un fichier vide : `server/.env` n'est pas lu du tout, donc aucun email, paiement ou envoi de photo réel **[vérifié]**. |
| À chaque démarrage, `index.js` cherche des photos sur Wikipédia et les écrit dans la base, jusqu'à 6 fois. Deux comparaisons pourraient voir des photos différentes. | La recherche est désactivée quand `FIORA_DATA_DIR` existe. |
| `npm run build` crée `client/dist`. S'il existe, le port 4000 sert cette ancienne version au lieu de renvoyer vers Vite. | Après chaque vérification, `client/dist` est retiré s'il n'existait pas avant. |
| Faux doublons : l'adresse du site suit une règle de plus pour l'email « prête » que pour le paiement ; les périodes utilisent `datetime()` pour les ventes et `date()` pour la caisse ; `adminEmails` se rabat sur `SMTP_USER` seulement dans `business.js` ; le nom d'un pot est découpé avec `-` dans `Product` mais pas dans `Costs` ; l'arrondi `r2` de `finance.js` accepte une valeur vide, `round2` de `pricing.js` non. | Ils restent séparés, avec un commentaire. |
| Le thème sombre et des corrections en fin de `styles.css` dépendent de l'ordre des règles. | Le découpage garde l'ordre ; le CSS construit doit être identique à l'octet près. |

## Solutions écartées

### A : tout réécrire d'un coup

*   **Pour** : résultat uniforme. **Contre** : une erreur serait très difficile à retrouver.
*   **Écartée** : trop risqué sans test.

### B : une couche « repositories » entre services et base

*   **Pour** : tout le SQL au même endroit. **Contre** : une trentaine de fonctions d'une ligne, et une seule base à gérer.
*   **Écartée** : plus de fichiers à ouvrir pour le même résultat.

### C : fusionner les `seed-data-vN.js` en un seul catalogue final

*   **Pour** : moins de fichiers. **Contre** : une base restée à une ancienne version ne saurait plus évoluer, et une erreur toucherait de vraies données.
*   **Écartée** : on range et on renomme, on ne fusionne pas.

### D : un fichier par mise à jour de la base

*   **Pour** : fichiers courts. **Contre** : 17 fichiers de plus, pour du code qui ne changera plus.
*   **Écartée** : `migrate.js` reste en place, avec ses fonctions remises dans l'ordre.

### E : seulement les tests et les corrections (phases 0 et 1)

*   **Pour** : l'essentiel de la sécurité, presque sans risque. **Contre** : les gros fichiers restent difficiles à modifier.
*   **Non retenue, mais possible à tout moment** (décision 4).

## Sécurité, retour arrière

*   `server/.env`, `server/data/`, `server/uploads/` et les données des clients ne sont jamais modifiés par ce travail. `reset-db` et `push-turso` ne sont jamais lancés.
*   Aucune phase ne change la structure de la base en ligne : B1 ajoute à `schema.sql` deux colonnes que `migrate.js` a déjà créées partout ailleurs.
*   Chaque phase est un ou plusieurs commits ; pour annuler : `git revert`. La structure de la base en ligne ne changeant pas, l'ancien code doit continuer à marcher ; je le vérifie sur une copie en phase 6. Seule exception : un mot de passe effacé par S7 ne revient pas.
*   Les phases 0 et 1 passent en premier pour pouvoir être mises en ligne seules : c'est **toi** qui les fusionnes dans `main`, quand tu veux.

## Plus tard

Limites acceptées aujourd'hui, à traiter séparément :

*   le catalogue pèse 940 Ko à chaque chargement ;
*   les pages admin sont téléchargées par tous les visiteurs ;
*   la limite d'essais de connexion est propre à chaque instance Vercel ;
*   `cors()` laisse n'importe quel site appeler l'API ;
*   la signature de mise à jour dépend du texte des fichiers ; un numéro de version serait plus simple.

--------------------------------------------------------------------------------

## Plan de réalisation détaillé

Les phases vont de la moins risquée à la plus risquée, avec deux exceptions : les failles passent tôt (phase 1) et la
documentation vient en dernier (phase 7).

### Ce que tu dois faire

1. Répondre aux quatre décisions ci-dessus, puis dire « ok » après chaque phase.
2. Avant tout envoi sur GitHub : limiter les variables Vercel à « Production ».
3. Avant le premier déploiement : lancer sur Turso la requête de la phase 0.
4. Avant de déployer S1 : vérifier la liste des admins dans la page Admin.
5. Relire les traductions de F2.
6. Avant de déployer la phase 6 : sauvegarder la base Turso.

### À la fin de chaque phase

1. `npm run build` passe.
2. `npm test` passe : les réponses de l'API sont identiques, sauf changement annoncé par la phase.
3. `npm run dev` démarre avec `FIORA_DATA_DIR` (dossier temporaire contenant une copie de la base) et `DOTENV_CONFIG_PATH` (fichier vide) ; `/api/health` et la page d'accueil répondent.
4. Phases 1 à 4 : je compare les pages (ou tu les contrôles à la main, selon la décision 3). Aucune différence, sauf F1 et F2 en phase 1, et F3 en phase 4.
5. À partir de la phase 2, aucune page traitée n'en importe une autre. La limite de 400 lignes est tenue côté client après la phase 4, côté serveur après la phase 5.
6. La somme de contrôle de `server/data/fiora.db` et `fiora.db-wal` est la même qu'au début de la phase.
7. Je lance `/code-review` et je corrige les bugs, les failles et les écarts au plan ; les autres remarques vont dans le résumé. Puis `/commit`, un résumé court, et **j'attends ton « ok »**.

ponytail (full) garde les solutions simples pendant toutes les phases. feature-dev sert aux phases 4 à 6. frontend-design
sert de garde-fou aux phases 2 à 4 : aucun changement visuel.

### Phase 0 : filet de sécurité

| Fichier | Action | Changement |
| --- | --- | --- |
| `server/src/db.js` | Modifier | Si `FIORA_DATA_DIR` existe : base dans ce dossier, photos dans son sous-dossier `uploads/`, Turso ignoré, erreur si `VERCEL` existe aussi. Sinon, rien ne change. |
| `server/src/push-turso.js` | Modifier | Refuse de démarrer si `FIORA_DATA_DIR` existe, pour ne jamais envoyer une base temporaire en ligne. |
| `server/src/index.js` | Modifier | Pas de recherche de photos quand `FIORA_DATA_DIR` existe. |
| `server/src/schema.sql` | Modifier | Table `pots` : ajouter `shape TEXT NOT NULL DEFAULT 'cone'` et `best_for TEXT` (B1). |
| `server/src/seed.js` | Modifier | `shape` vaut `'cone'` quand la donnée n'en a pas, comme `in_shop` (B1). |
| `server/test/api.test.js` | Créer | Voir ci-dessous. |
| `server/test/api.snapshot.json` | Créer | Réponses de référence. |
| `package.json` | Modifier | Script `test` : `node --test server/test/api.test.js`. |
| `docs/refactor-plan.md` | Ajouter au dépôt | Ce document. |

**Test de l'API.** Ce test enregistre les réponses actuelles de l'API, puis signale toute différence. Il utilise `node:test`,
inclus dans Node.

*   **Préparation** : fixer d'abord les variables (`FIORA_DATA_DIR` temporaire, `DOTENV_CONFIG_PATH` vide, `ADMIN_EMAILS`, `PUBLIC_URL`, fausses clés Flouci et Google), puis charger `app.js` avec `await import()`, car `db.js` lit ces variables au chargement. Base neuve en mémoire, `createApp(db)`.
*   **Réseau** : `fetch` est remplacé par une table de réponses (Flouci, Google) et refuse toute autre adresse.
*   **Ce qui est appelé** : chaque route au moins une fois, en visiteur, client et admin, erreurs 400, 401, 403 et 404 comprises. Avant `refresh-photos`, toutes les plantes sauf une reçoivent une photo : cette route attend 0,4 s par plante.
*   **Ce qui est neutralisé** : dates, mois, jetons, clés, noms de fichiers et `migrate_hash`. Les ventes et dépenses datées sont recréées à la date du jour.
*   **Catalogue et `/overview`** : après neutralisation, une somme de contrôle, le nombre d'éléments et la **liste des champs** de chaque type d'objet, pour voir lequel change.
*   **Aperçus de partage** : seulement le titre et les balises `og:`. Ils exigent `client/dist` ; s'il manque, le test s'arrête avec un message clair.
*   **Base neuve** : un second test compare le contenu de chaque table.
*   **Mise à jour** : `UPDATE_SNAPSHOT=1` réécrit la référence ; je relis les différences avant chaque commit.

**Requête à lancer sur Turso avant le premier déploiement** (lecture seule) :
`SELECT id, name, height_buy, height_adult, width_adult FROM plants WHERE placement IS NULL;`
Si elle renvoie des plantes, ne déploie pas encore : donne-leur d'abord un emplacement dans l'admin, sinon leurs tailles
seront remplacées par les tailles conseillées.

**Comparaison des pages (décision 3).** Un script temporaire lance deux serveurs le même jour, sur la même base : l'un avec le
dernier commit de la phase précédente (extrait dans un dossier temporaire), l'autre avec le code actuel. Il ouvre chaque
adresse de `App.jsx` en français et en arabe, et chaque onglet admin, puis compare le HTML, animations et 3D neutralisées. En
phase 2, où des règles CSS sont supprimées, il compare aussi des captures d'écran en taille téléphone et ordinateur, en thème
clair et sombre. Avant de m'y fier, je casse une page exprès pour vérifier qu'il le détecte.

### Phase 1 : failles et défauts (selon tes décisions 1 et 2)

Un commit par numéro : tu peux refuser chacun séparément, sauf **S1 et S7, qui vont ensemble**. Sans S7, une personne pourrait
s'inscrire avec ton email, attendre que tu te connectes avec Google, et devenir admin avec son propre mot de passe.

| Nº | Fichiers modifiés | Changement | Vérification |
| --- | --- | --- | --- |
| S1 | `server/src/auth.js`, `server/.env.example`, `README.md` | Dès qu'un admin existe, s'inscrire ou se connecter par mot de passe ne donne plus le rôle admin. Seule la première installation fait exception ; l'email doit alors être dans `ADMIN_EMAILS` si cette liste est remplie. Google, qui vérifie l'email, garde la règle actuelle. Les admins existants le restent. | Un admin existe ; inscription avec un email de `ADMIN_EMAILS` → rôle `client`. |
| S7 | `server/src/auth.js` | À la première liaison Google d'un compte à mot de passe : effacer ce mot de passe et ses sessions. La personne peut en remettre un dans son profil. | Inscription, puis Google avec le même email → l'ancien mot de passe et l'ancien jeton sont refusés. |
| S2 | `server/src/routes/public.js` | `settle`, la fonction qui confirme un paiement, n'utilise que la référence enregistrée à la création. Sans référence, elle ne change rien et renvoie le statut actuel : tu confirmes à la main dans Coûts → Commandes. Une référence différente est notée dans le journal. | `?payment_ref=X` sur une commande sans référence → statut inchangé, prestataire non appelé. |
| S3 | `server/src/routes/public.js` | `settle` ne change rien si la commande n'est pas Flouci ou Konnect, ou si elle est déjà payée. | Commande « livraison » payée → reste `paye`. |
| S4 | `server/src/lib/util.js` (créer), `app.js`, `auth.js`, `routes/public.js`, `admin.js`, `business.js`, `facebook.js` | Nom, téléphone, ville et note convertis en texte. `asyncRoute` entoure chaque route `async` et transmet ses erreurs au gestionnaire d'erreurs. | `customer_name: 123` → 201, le serveur continue. |
| S5 | `server/src/routes/public.js`, `auth.js` | Champs autorisés, ci-dessous. | Aucun champ contenant `cost`, `profit` ou `purchase_price` hors de `/api/admin`. |
| S6 | `server/src/uploads.js`, `app.js` | Extension choisie d'après le type accepté. `/uploads` ne sert que `.jpg`, `.jpeg`, `.png`, `.webp` et `.gif`, avec l'en-tête `nosniff` (interdit au navigateur de traiter une photo comme une page). | `x.html` envoyé comme `image/png` → enregistré en `.png` ; un ancien `.html` → 404. |
| S8 | `client/public/sw.js` | Ne garder en cache, parmi les routes `/api/`, que le catalogue, le dictionnaire et les avis. Nouveau nom de cache pour effacer l'ancien. | Dans le navigateur : rien de `/api/auth` ni `/api/orders` dans le cache. |
| S9 | `server/src/auth.js`, `routes/admin.js` | Limite de 10 inscriptions par 15 minutes et par adresse IP, avec un compteur séparé de la connexion. Tous les réglages sont vérifiés avant d'en enregistrer un. | 11ᵉ inscription → 429 ; un réglage invalide → aucun enregistré. |
| F1 | `server/src/routes/public.js`, `client/src/pages/Home.jsx` | Accepter aussi les photos `https://….public.blob.vercel-storage.com/uploads/…`. | Adresse Blob → acceptée ; autre site → refusée. |
| F2 | `client/src/i18n-ar.js`, `components/Favorites.jsx`, `pages/Account.jsx` | Traductions ci-dessous. | Pages en arabe dans le navigateur. |

**Champs autorisés (S5).** Commande (`POST /orders`, `/orders/:id`, `/auth/my-orders`) : les champs que `/orders/:id` renvoie
déjà, et des lignes sans `cost` ; la création garde `key`, `pay_url` et `payment_info`. Pack : `id`, `name`, `description`,
`price`, `image_url`, `active`, `featured`, `is_coupe`, `pot`, `pot_id`, `items` (sans `cost`), `separate_price`,
`available`. Plantes et pots : inchangés, ils cachent déjà `purchase_price` ; le test les surveille.

**Traductions proposées (F2), à relire :**

| Français | Arabe | Français | Arabe |
| --- | --- | --- | --- |
| Mode clair | الوضع الفاتح | Filtrer | تصفية |
| Mode sombre | الوضع الداكن | Favoris | المفضلة |
| Passer en mode clair | التبديل إلى الوضع الفاتح | Vue | العرض |
| Passer en mode sombre | التبديل إلى الوضع الداكن | Plus petit | أصغر |
| Modèle de pot | شكل الأصيص | Plus grand | أكبر |
| Rempotage inclus | النقل إلى الأصيص مشمول | Tout voir | عرض الكل |
| Bientôt de retour | سيعود قريبًا | Rechercher une plante… | ابحث عن نبتة… |
| Pas encore en vente | غير معروض للبيع بعد | Effacer | مسح |
| Pack | باقة | Ajouter aux favoris | أضف إلى المفضلة |
| Administrateur | المسؤول | Retirer des favoris | إزالة من المفضلة |
| Chargement… | جارٍ التحميل… | | |

« Pas encore de favoris : touchez le ♡ sur une plante pour la garder ici. » → « لا توجد مفضلات بعد: اضغط على ♡ عند أي نبتة لحفظها هنا. »

F3 est corrigé en phase 4, avec la formule de coût.

### Phase 2 : code mort et outils partagés du client

**Commit 1, code mort**

| Fichier | Action | Changement |
| --- | --- | --- |
| `client/_t.mjs`, `client/src/pages/Orders.jsx` | Supprimer | Jamais importés. |
| `client/src/pages/ShareView.jsx` | Modifier | Retirer l'ancien `ShareCompo`. |
| `client/src/i18n-ar.js` | Modifier | Retirer les clés absentes du code client **et** serveur, et la **première** entrée « Intérieur » (ligne 243) : c'est la seconde qui s'affiche aujourd'hui. |
| `client/src/styles.css` | Modifier | Retirer les règles dont les classes ne sont utilisées ni dans le client ni dans le serveur. Garder les noms composés à l'exécution : `cols-`, `diff-`, `size-`, `status-`, `tox-`, `row-`, et `.dot.parfait`, `.dot.ok`, `.dot.attention`. |
| `AuthCard`, `InstallHint`, `Modal`, `Share`, `OrderStatus`, `Account`, `Composer`, `Product` | Modifier | Retirer les 9 imports inutilisés. |

**Commit 2, déplacements seuls** (depuis `client/src/`, imports mis à jour partout)

| Origine | Destination |
| --- | --- |
| `api.js`, `i18n.js`, `i18n-ar.js` | `lib/` |
| `auth.jsx` | `state/` |
| `gifts.js`, `growth.js`, `postCaptions.js` | `content/` |
| `components/plants3d.js`, `potShapes.js`, `scene3d.js`, `snapshot3d.js`, `Pot3D.jsx` | `three/` |
| `utils.js` : `money`, `norm`, `seasonMonths`, `inSeason` | `lib/format.js` |
| `utils.js` : `availability`, `MONTHS`, toutes les listes de libellés et le code de traduction exécuté au chargement | `lib/labels.js` |
| `pages/ShareView.jsx` | `pages/PackPage.jsx` ; `PackCollage` et `CoupeVisual` dans `components/PackVisual.jsx` |

**Commit 3, fonctions partagées**

| Fichier | Contenu |
| --- | --- |
| `lib/catalog.js` | `productsFrom` (de `Shop` : un produit **par plante**, avec son pot conseillé) ; `groupPots` et `groupPlants` (de `Composer` : regroupement par modèle, gardés distincts) |
| `lib/links.js` | `FACEBOOK_URL` et `INSTAGRAM_URL` (de `Home`), `siteUrl` (de `utils.js`), `isLocalUrl` (3 copies), lien WhatsApp (4 copies) |
| `lib/storage.js` | `readStore`, `writeStore` (9 copies). Clés `fiora-*` inchangées. Exception : `index.html` lit le thème avant React, il garde son code. |
| `state/cart.js`, `state/favorites.js` | Logique sortie de `components/Cart.jsx` et `Favorites.jsx`, qui gardent l'affichage et `HeartIcon` |
| `components/icons.jsx`, `ProductImage.jsx` | `BagIcon` et `ProductImage` (de `Shop`). Le sac du panier a un trait et une taille différents : ce sont des paramètres. |

### Phase 3 : découper `styles.css`

`client/src/styles.css` est supprimé et remplacé par `client/src/styles/`, où `index.css` importe les morceaux **dans l'ordre
actuel** : `base.css` (du début à « Coûts »), `pages.css` (de « Coûts » au « Studio de composition »), `studio.css` (jusqu'aux
blocs de l'en-tête), `shop.css` (en-tête, boutique, produit), `dark.css` (de « DARK MODE » à la fin). `main.jsx` change son
import. **Preuve** : le CSS produit par `npm run build` est identique à l'octet près.

### Phase 4 : les trois grosses pages

Un commit par page. `App.jsx` change ses imports. Les fichiers d'origine sont supprimés.

| Origine | Fichiers créés |
| --- | --- |
| `pages/Costs.jsx` | Dans `pages/costs/` : `CostsPage.jsx` (chargement, menu) ; `StockAlert.jsx` (avec `groupStock` et `splitName`) ; `CombosTab.jsx`, `MatrixTab.jsx`, `PotsTab.jsx`, `OrdersTab.jsx`, `PacksTab.jsx`, `SalesTab.jsx`, `FinanceTab.jsx` ; `PlantsTab.jsx` (avec `QuickPhoto` et `PhotoRefresh`) ; `SettingsTab.jsx` (avec `MailTest`) ; `PriceModal.jsx`, `ManualSaleForm.jsx`, `ExpenseForm.jsx` ; `ui.jsx` (`Stat`, `RankList`, `MonthlyChart`, `CashChart`) |
| `pages/Publications.jsx` | Dans `pages/publications/` : `PublicationsPage.jsx`, `postImage.js` (dessin de l'image) |
| `pages/Composer.jsx` | Dans `pages/composer/` : `ComposerPage.jsx`, `PotCatalog.jsx`, `PlantCatalog.jsx`, `Swatches.jsx`, `PackCard.jsx` |
| Formule de coût (`Costs.jsx` deux fois, `AdminForms.jsx`) | `lib/cost.js`, selon la règle du serveur (`pricing.js`), emballage et main-d'œuvre compris. L'aperçu peut changer d'un centime. **Si F3 est refusé**, ce fichier n'est pas créé et les formules restent telles quelles. |

### Phase 5 : routes et services du serveur

Un commit par groupe, dans cet ordre. Les requêtes SQL et les messages d'erreur ne changent pas. Un fichier déplacé est mis à
jour partout où il est importé ; `app.js`, `index.js`, `uploads.js`, `migrate.js` et `seed.js` sont concernés.

| Commit | Changement |
| --- | --- |
| 5a | `lib/util.js` (créé ici si S4 est refusé) reçoit `round2` et `baseUrl(req)`. Créer `lib/columns.js` (`PLANT_COLS`, `POT_COLS`, de `seed.js`). Déplacer `mailer.js`, `photos.js`, `pricing.js`, `payments.js` dans `services/`. `createPayment` reçoit l'adresse du site au lieu de `req`. |
| 5b | Créer `services/settings.js` : `DEFAULT_SETTINGS` et `getSettings` (de `db.js`), `extraSettings` (de `orders.js`), `b2bSettings` (de `business.js`). |
| 5c | Déplacer `orders.js` dans `services/`. Il reçoit `createOrder` et `settle` (de `routes/public.js`), la vente directe et l'email « prête » (de `routes/admin.js`). `routes/public.js` et `routes/business.js` ne sont pas découpés ; ils perdent seulement ce code. |
| 5d | Créer `services/accounts.js` (mots de passe, `createSession`, `roleFor`, `publicUser`) et `routes/auth.js` (routes et limites d'essais). `auth.js` garde `loadUser`, `requireUser`, `requireAdmin`. |
| 5e | Remplacer `routes/admin.js` par le dossier ci-dessous ; `app.js` importe `routes/admin/index.js`. Créer `services/sales.js` (calculs de `/sales` et `/overview`). |
| 5f | Sortir `shareMeta` de `app.js` vers `services/share-meta.js` ; elle reçoit l'adresse au lieu de `req`. |

Un service signale une erreur avec `HttpError(status, message, extra)`, défini dans `lib/util.js`. La route la renvoie dans le
même format qu'aujourd'hui ; `extra` sert à l'échec de paiement, qui renvoie aussi `id` et `key`.

L'adresse du site suit deux règles à garder séparées : `PUBLIC_URL` puis l'hôte (paiement, partage) ; `PUBLIC_URL`, puis
l'origine du navigateur, puis l'hôte (email « prête »). Chaque route calcule la sienne et la transmet.

| Fichier de `routes/admin/` | Routes |
| --- | --- |
| `index.js` | `requireAdmin` avant tout, puis branchement des autres fichiers, de `finance.js`, `facebook.js` et `business.js` ; `/upload` |
| `catalog.js` | `/plants`, `/pots`, `/packs`, `/compositions`, `/composition-photo`, `/refresh-photos` |
| `orders.js` | `/orders`, `/orders/manual`, `/orders/:id`, `/orders/:id/notify-ready` |
| `stats.js` | `/overview`, `/sales` |
| `users.js` | `/users`, `/reviews` |
| `settings.js` | `/settings`, `/simulate`, `/mail/test` |

### Phase 6 : données des mises à jour de la base (la plus risquée)

| Fichier | Action | Changement |
| --- | --- | --- |
| `server/src/seed-data.js`, `seed-data-v2`, `v3`, `v4`, `v5`, `v8`, `v10`, `v13`, `v15`, `v19` | Déplacer vers `migration-data/v01.js`, `v02.js`, … `v19.js` | Contenu identique, sauf l'export mort `SUCC_TYPES`. `v04.js` (emplacements conseillés) ne correspond à aucune étape mais sert à chaque vérification : un commentaire en tête l'explique. |
| `server/src/migrate.js`, `seed.js` | Modifier | Chemins d'import ; fonctions de `migrate.js` remises dans l'ordre de 2 à 19, contenu inchangé. |
| `server/src/app.js` | Modifier | Le calcul de la signature devient une fonction `migrationHash(dossier)`, qui couvre aussi `migration-data/`, fichiers triés par nom. |
| `server/test/api.test.js` | Modifier | Une base en version 19 ne change pas. Sur une copie temporaire du dossier, modifier un fichier de `migration-data/` change la signature. |

Le test de la phase 0 vérifie qu'une base neuve garde le même contenu. En plus, je compare table par table une copie de ta
base locale avant et après, puis je la rouvre avec l'ancien code. La base en ligne n'est pas testée : fais une sauvegarde
Turso avant de déployer cette phase.

### Phase 7 : documentation

| Fichier | Action | Changement |
| --- | --- | --- |
| `README.md` | Modifier | Nouvelle architecture, `npm test`, et corrections : il parle encore d'un code PIN et de 53 plantes. |
| `CLAUDE.md` | Créer | Projet, commandes, couches, conventions, pièges (base locale et en ligne, signature de mise à jour, Vercel). |
| `DEPLOIEMENT.md` | Modifier | Limiter les variables à « Production ». |

Je te remets aussi une liste de contrôles à faire à la main : commande, panier, connexion Google, admin, arabe, partage, paiement.

--------------------------------------------------------------------------------

*Rédigé avec EGM*
