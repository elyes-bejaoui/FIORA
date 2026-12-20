# Mettre FIORA en ligne (Vercel + Turso + Vercel Blob)

- **Vercel** : héberge le site et l'API (`api/index.js`).
- **Turso** : la base de données en ligne (SQLite, même contenu que `server/data/fiora.db`).
- **Vercel Blob** : les photos envoyées depuis le site (avis, avatars, photos admin).
- Les photos déjà présentes dans `server/uploads/` sont copiées dans `client/public/uploads/`.

Sur ton PC, rien ne change : sans `TURSO_DATABASE_URL`, le site utilise `server/data/fiora.db`.

## 1. Sur ton PC
```bash
npm install          # installe libsql (remplace better-sqlite3) et met à jour package-lock.json
npm run dev          # vérifie que tout marche comme avant
```

## 2. Créer la base Turso et y copier tes données
1. Crée un compte sur https://turso.tech, puis une base `fiora` (région Europe).
2. Récupère son **URL** (`libsql://fiora-xxx.turso.io`) et crée un **jeton** (token).
3. Mets-les **temporairement** dans `server/.env` :
   ```
   TURSO_DATABASE_URL=libsql://...
   TURSO_AUTH_TOKEN=...
   ```
4. Copie ta base : `npm run push-turso -w server`
5. **Retire ces deux lignes de `server/.env`** (sinon ton PC travaillerait sur la base en ligne).

## 3. Envoyer le code sur GitHub
```bash
git add -A && git commit -m "Déploiement Vercel + Turso" && git push
```

## 4. Créer le projet Vercel
1. https://vercel.com → Add New → Project → importe le dépôt `FIORA`.
2. Framework : **Other** (les réglages sont dans `vercel.json`).
3. **Environment Variables** : copie toutes les lignes de `server/.env` (sauf `PORT`),
   plus `TURSO_DATABASE_URL` et `TURSO_AUTH_TOKEN`. Coche **uniquement « Production »** pour toutes :
   sinon, les versions d'essai de Vercel écriraient dans ta vraie base.
4. Deploy.
5. Projet → **Storage** → Create → **Blob** → connecte-le au projet (ajoute `BLOB_READ_WRITE_TOKEN`), puis **Redeploy**.

## 5. Après la mise en ligne
- `PUBLIC_URL` = l'adresse du site (ex. `https://fiora.vercel.app`), puis Redeploy.
- Google Cloud → identifiants OAuth → ajoute cette adresse dans « Origines JavaScript autorisées ».

## Limites à connaître
- Photos envoyées : 4 Mo maximum en ligne (limite Vercel).
- Le plan gratuit Vercel (Hobby) est réservé à un usage personnel non commercial.
