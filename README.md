# 🌿 FIORA — Green Carthage by Elyes

Application web **et mobile** (installable sur téléphone) avec 3 parties :

| Partie | Pour qui | Ce qu'elle fait |
|---|---|---|
| 🪴 **Composer** | Clients | Choisir n'importe quelle plante + n'importe quel pot (3 catégories), l'app **conseille le pot idéal** et explique pourquoi, aperçu avec photo réelle, prix, panier, commande (enregistrée + WhatsApp). |
| 🔑 **Compte** | Clients | Connexion **Google** ou email + mot de passe, profil, suivi des commandes. |
| 🛡️ **Admin** | Administrateur | Tous les comptes : infos, connexions, commandes, total dépensé, appareils ; rendre admin, bloquer, supprimer. |
| 🔍 **Recherche** | Tous | Barre de recherche en haut : plantes (nom français, arabe, latin) et pots. |
| 🔗 **Liens de partage** | Tous | Chaque composition a sa page (`/c/plante/pot`) et chaque pack aussi (`/pack/id`), avec photo, prix et bouton Commander. Bouton « Partager » : Facebook, WhatsApp, lien à copier, QR. Une fois en ligne, l’aperçu Facebook affiche la photo et le prix. |
| 🎁 **Packs & cadeau** | Clients / admin | Packs à prix fixe (ex. Pack découverte 50 DT) + option emballage cadeau avec message sur la carte. |
| 🌸 **Saisons** | Clients | Les plantes du mois sont mises en avant automatiquement (« De saison »). |
| ⭐ **Avis clients** | Clients / admin | Avis avec note et photo, publiés après ta validation (Admin → Avis). Badge « Achat vérifié ». |
| 💳 **Paiement** | Clients | À la livraison, Flouci, Konnect, ou D17 (manuel), selon les clés mises dans `server/.env`. Page de suivi de commande pour le client. |
| 📈 **Ventes** | Administrateur | Chiffre d’affaires, bénéfice réel, plantes les plus vendues, compositions, plantes qui ne partent pas, 12 derniers mois. |
| 📦 **Stock automatique** | Administrateur | Le stock baisse quand une commande passe en « confirmée » ou « livrée », remonte si elle est annulée. Alerte « stock faible ». |
| 🏷️ **Étiquettes QR** | Administrateur | Étiquettes à imprimer et coller sur les pots : le QR ouvre la fiche d’entretien. |
| 📊 **Coûts** | Administrateur | Coût réel de **toutes** les combinaisons plante × pot, prix de vente, bénéfice, marge, tableau croisé coloré, gestion du stock, des plantes, des pots, des photos, des commandes et des réglages. |
| 📖 **Dictionnaire** | Clients | Fiches d'entretien de 53 plantes et fleurs (lumière, arrosage été/hiver, température, terre, engrais, rempotage, bouturage, toxicité, problèmes, conseils pour Tunis). Recherche, filtres, impression de la fiche pour la donner avec la plante. |

## Technologies

- **Next.js 16** (App Router) : les pages (`src/app/`) et l'API (`src/app/api/`) dans un seul projet, un seul serveur. PWA installable sur Android et iPhone
- **Logique de la boutique** (prix, commandes, comptes) : dossier `server/`, appelé par l'API
- **Base de données** : SQLite (fichier `server/data/fiora.db`, créé automatiquement)

## Démarrer dans VS Code

1. Installe **Node.js 20 ou plus récent** : https://nodejs.org (version LTS).
2. Ouvre le dossier `fiora` dans VS Code (*Fichier → Ouvrir le dossier*).
3. Ouvre le terminal (*Terminal → Nouveau terminal*) et tape :

```bash
npm install
```

4. Crée ton fichier de configuration : copie `server/.env.example` en `server/.env` et change le code PIN (et ton numéro WhatsApp).
5. Lance l'application :

```bash
npm run dev
```

6. Ouvre **http://localhost:4000** dans ton navigateur.

La base de données se remplit toute seule au premier lancement avec ton stock du 10/11/2026 (13 plantes, 5 pots, tes prix de vente fixés).

**Premier compte = administrateur** : si `ADMIN_EMAILS` est vide dans `server/.env`, le tout premier compte créé devient administrateur (accès à Coûts et Admin). Crée donc ton compte en premier, ou mets ton email dans `ADMIN_EMAILS`. Dès qu'un admin existe, un autre email de `ADMIN_EMAILS` devient admin en se connectant avec **Google** (email vérifié) ; avec un mot de passe, nomme-le depuis la page Admin.

## Connexion Google (à faire une fois)

1. Va sur https://console.cloud.google.com/ → crée un projet « FIORA ».
2. *API et services → Écran de consentement OAuth* : type **Externe**, nom « FIORA », ton email.
3. *API et services → Identifiants → Créer des identifiants → ID client OAuth* → type **Application Web**.
4. *Origines JavaScript autorisées* : ajoute `http://localhost` et `http://localhost:4000` (plus tard, l'adresse https de ton site en ligne).
5. Copie l'**ID client** (il finit par `.apps.googleusercontent.com`) dans `server/.env` :
   ```
   GOOGLE_CLIENT_ID=123456-xxxx.apps.googleusercontent.com
   ```
6. Redémarre (`Ctrl + C` puis `npm run dev`) : le bouton « Continuer avec Google » apparaît dans Connexion.

## Photos réelles

- **Automatique** : au démarrage, le serveur cherche une vraie photo de chaque plante sur Wikipédia (il faut Internet). Bouton « 🔄 Photos réelles » dans *Coûts → Plantes* pour relancer.
- **Tes photos** : *Coûts → Plantes* → clique sur la vignette d'une plante pour envoyer ta photo (elle remplace celle de Wikipédia).
- **Photo d'une composition** : *Coûts → Combinaisons* → clique sur une ligne → « Photo réelle de cette composition ». Les clients voient alors ta vraie photo plante + pot.

## Paiement en ligne

Par défaut seul le **paiement à la livraison** est proposé. Chaque moyen s'active dès que ses clés sont dans `server/.env` (redémarre ensuite) :

- **Flouci** : crée un compte développeur sur https://docs.flouci.com → une application de test « TEST APP » est fournie. Copie ses clés dans `FLOUCI_PUBLIC_KEY` et `FLOUCI_PRIVATE_KEY`. En production, remplace-les par les clés de *Accepter en ligne → API*.
- **Konnect** : https://konnect.network → tableau de bord → clé API (`KONNECT_API_KEY`) et identifiant du portefeuille (`KONNECT_WALLET_ID`). Sandbox par défaut ; en production mets `KONNECT_API_URL=https://api.konnect.network/api/v2` (vérifie l'adresse exacte dans ton tableau de bord Konnect).
- **D17** : il n'existe pas d'API publique pour les commerçants. Mets ton numéro dans `D17_PHONE` : le client voit les instructions, t'envoie l'argent, et tu passes la commande en « Payé » dans *Coûts → Commandes*.

Le serveur vérifie toujours le paiement directement auprès de Flouci / Konnect (montant compris) avant de marquer une commande « Payé ». Pour que les retours de paiement marchent en ligne, mets l'adresse du site dans `PUBLIC_URL`.

## Emails « ta commande est prête »

Quand tu passes une commande en **« Prête »** (Coûts → Commandes), le client reçoit automatiquement un email : sa commande est prête et sera livrée bientôt, avec le détail et un lien de suivi. Il faut que le client ait donné son email (compte ou champ email du panier). Configuration avec Gmail, une seule fois :

1. Active la **validation en 2 étapes** sur ton compte Google : https://myaccount.google.com/security
2. Crée un **mot de passe d'application** : https://myaccount.google.com/apppasswords → nom « FIORA » → Google affiche 16 lettres.
3. Dans `server/.env` :
   ```
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=465
   SMTP_USER=ton.adresse@gmail.com
   SMTP_PASS=les16lettressansespaces
   MAIL_FROM="FIORA <ton.adresse@gmail.com>"
   ```
4. Lance `npm install` (nouvelle bibliothèque d'envoi d'emails), puis `npm run dev`.
5. Teste dans **Coûts → Réglages → Emails aux clients → Tester**.

Gmail permet environ 500 emails par jour, largement suffisant.

## Publier sur Facebook depuis l'app

Dans *Coûts → 📣 Publications*, le bouton **« Publier sur ma page Facebook »** publie l'image et le texte directement sur la page FIORA. À configurer une seule fois :

1. Va sur https://developers.facebook.com → **Mes apps → Créer une app** (type « Entreprise » ou « Autre »), nomme-la « FIORA ». Tu restes en mode développement : c'est suffisant pour publier sur ta propre page.
2. Ouvre l'**Explorateur de l'API Graph** (Outils → Graph API Explorer), choisis ton app, puis **Générer un jeton d'accès** en cochant les permissions `pages_show_list`, `pages_read_engagement` et `pages_manage_posts`. Accepte pour la page FIORA.
3. Pour un jeton qui n'expire pas vite : ouvre l'**outil de débogage du jeton d'accès**, colle le jeton et clique sur **« Prolonger le jeton d'accès »** (jeton longue durée).
4. Dans l'Explorateur, avec ce jeton longue durée, fais la requête `GET me/accounts` : tu obtiens l'`id` de ta page et son `access_token` (le jeton de la page).
5. Mets-les dans `server/.env` :
   ```
   FB_PAGE_ID=61595878661464
   FB_PAGE_TOKEN=le_jeton_de_la_page
   ```
   (vérifie l'ID exact renvoyé par `me/accounts`), puis redémarre `npm run dev`.

⚠️ Ne partage jamais ce jeton : il permet de publier sur ta page. S'il expire, l'app t'affiche un message : refais les étapes 2 à 5.

Instagram : la publication directe demande un compte Instagram professionnel relié à la page et une image accessible en ligne ; utilise pour l'instant « Télécharger » ou « Partager (téléphone) ».

## Catégories de pots

`naturel` = terre cuite non colorée · `unicolore` = terre cuite colorée d'une seule couleur · `multicolore` = pot coloré de plusieurs couleurs. Le conseil de pot tient compte de la taille, du besoin en eau de la plante (la terre cuite naturelle sèche vite, idéale pour plantes grasses), du style (fleurs → pot uni, feuillage vert → pot décoré), du drainage et du stock.

## L'ouvrir sur ton téléphone

- Ton téléphone et ton PC doivent être sur le **même Wi-Fi**.
- Quand tu lances `npm run dev`, le terminal affiche une adresse **Network** du type `http://192.168.1.25:4000` : ouvre-la sur le téléphone.
- Pour l'**installer comme une vraie app** (icône, plein écran, mode hors ligne) : il faut que l'app soit en ligne en **https** (voir « Version de production »). Ensuite, Chrome Android : menu ⋮ → *Installer l'application* ; iPhone Safari : Partager → *Sur l'écran d'accueil*. Sur le Wi-Fi local (http), « Ajouter à l'écran d'accueil » crée seulement un raccourci.

## Version de production (une seule adresse)

```bash
npm start
```

Compile le site et le lance sur **http://localhost:4000**. Pour le mettre en ligne : voir `DEPLOIEMENT.md` (Vercel). Sur un autre hébergeur (Render, Railway, VPS) : `npm run build` puis `npx next start`, qui prend le port donné par l'hébergeur.

## Commandes utiles

| Commande | Effet |
|---|---|
| `npm run dev` | Lance le site en développement sur le port 4000 |
| `npm start` | Version production sur le port 4000 |
| `npm test` | Vérifie l'API sur une base temporaire (ta base n'est pas touchée) |
| `npm run reset-db` | ⚠️ Efface la base et la recrée avec les données de départ |

Pour **voir la base de données** dans VS Code : installe l'extension recommandée *SQLite Viewer*, puis clique sur `server/data/fiora.db`.

## Comment les prix sont calculés

```
Coût réel  = (prix plante + prix pot + terreau/cailloux 1,5 DT) × (1 + 10 % transport et pertes)
Prix vente = ton prix fixé à la main  — sinon —  coût réel × 1,6 arrondi au dinar supérieur
Bénéfice   = prix de vente − coût réel
```

Les 3 paramètres (1,5 DT, 10 %, ×1,6) se changent dans **Coûts → Réglages**. Pour fixer un prix : clique sur une ligne dans **Combinaisons** ou une case du **Tableau croisé**. Les prix d'achat ne sont **jamais** envoyés aux clients : ils sont réservés aux comptes administrateurs.

## Structure du projet

```
fiora/
├── package.json            ← commandes (npm run dev)
├── next.config.mjs         ← réglages Next.js
├── public/                 ← images, icônes, manifest, service worker (app mobile)
├── src/
│   ├── app/                ← une adresse = un dossier (boutique/, c/[plantId]/[potId]/, api/…)
│   ├── views/              ← contenu des pages : Composer, Costs, Dictionary, PlantCare…
│   ├── components/         ← aperçu pot + plante, formulaires, fenêtres
│   ├── Shell.jsx           ← en-tête et barre du bas, communs à toutes les pages
│   └── router.jsx          ← liens et navigation
└── server/
    ├── .env.example        ← réglages à copier dans server/.env
    ├── src/
    │   ├── app.js          ← assemble l'API, prépare la base
    │   ├── http.js         ← relie les routes à Next.js
    │   ├── schema.sql      ← tables : plants, pots, compositions, settings, orders
    │   ├── seed-data.js    ← ton stock + fiches d'entretien (modifiable)
    │   ├── pricing.js      ← calcul des coûts et des prix
    │   └── routes/         ← API publique et API admin
    ├── data/fiora.db       ← la base SQLite (créée au lancement)
    └── uploads/            ← photos envoyées depuis l'app
```

## API

| Méthode | Route | Accès |
|---|---|---|
| GET | `/api/catalog` | public : plantes, pots, prix, conseils de pot |
| GET | `/api/dictionary`, `/api/dictionary/:id` | public |
| POST | `/api/orders` | public (liée au compte si connecté) |
| POST | `/api/auth/register`, `/login`, `/google`, `/logout` | comptes |
| GET/PUT | `/api/auth/me`, GET `/api/auth/my-orders` | connecté |
| GET | `/api/admin/overview` | admin : coûts, marges, stats |
| GET/PATCH/DELETE | `/api/admin/users`, `/api/admin/users/:id` | admin : comptes |
| POST/PUT/DELETE | `/api/admin/plants`, `/api/admin/pots` | admin |
| PUT/DELETE | `/api/admin/compositions`, PUT `/api/admin/composition-photo` | admin |
| POST | `/api/admin/refresh-photos`, `/api/admin/upload` | admin |

L'authentification utilise un jeton envoyé dans l'en-tête `Authorization: Bearer …` (mots de passe chiffrés avec scrypt).
