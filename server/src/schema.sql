-- =====================================================================
-- FIORA — schéma de la base de données (SQLite)
-- =====================================================================
PRAGMA foreign_keys = ON;

-- Plantes : sert à la fois au stock / aux coûts ET au dictionnaire.
-- in_shop = 1 -> la plante est proposée dans le composeur client.
CREATE TABLE IF NOT EXISTS plants (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  name            TEXT    NOT NULL,
  arabic_name     TEXT,
  latin_name      TEXT,
  emoji           TEXT    DEFAULT '🌿',
  category        TEXT    NOT NULL DEFAULT 'interieur', -- interieur | exterieur | succulente | fleurie | aromatique
  size            TEXT    NOT NULL DEFAULT 'moyen',     -- petit | moyen | grand
  gamme           TEXT    NOT NULL DEFAULT 'normal',    -- appel | normal | premium | saison
  purchase_price  REAL    NOT NULL DEFAULT 0,           -- prix d'achat (DT)
  stock_qty       INTEGER NOT NULL DEFAULT 0,
  in_shop         INTEGER NOT NULL DEFAULT 1,
  image_url       TEXT,
  description     TEXT,
  season_note     TEXT,
  -- Fiche d'entretien (dictionnaire)
  difficulty      INTEGER NOT NULL DEFAULT 1,           -- 1 facile, 2 moyen, 3 délicat
  light           TEXT,
  water_summer    TEXT,
  water_winter    TEXT,
  temperature     TEXT,
  humidity        TEXT,
  soil            TEXT,
  fertilizer      TEXT,
  repotting       TEXT,
  propagation     TEXT,
  toxicity_level  TEXT    DEFAULT 'faible',            -- aucune | faible | toxique
  toxicity        TEXT,
  problems        TEXT,
  tunis_tips      TEXT,
  water_need      TEXT    DEFAULT 'moyen',             -- sec | moyen | humide (conseil de pot)
  wiki_title      TEXT,                                -- article Wikipédia pour la photo réelle
  wiki_image      TEXT,                                -- photo trouvée automatiquement
  wiki_page       TEXT,                                -- lien vers la page (crédit photo)
  season_months   TEXT,                                -- mois de saison, ex. "11,12,1,2" 
  placement       TEXT,                                -- où la placer : fenetre_soleil | fenetre_lumineuse | piece_claire | exterieur_soleil | exterieur_mi_ombre
  placement_alt   TEXT,                                -- autre endroit possible
  placement_note  TEXT,                                -- conseil d'emplacement
  height_buy      INTEGER,                             -- hauteur de la plante à l'achat (cm, sans le pot)
  height_adult    INTEGER,                             -- hauteur adulte en pot (cm)
  width_adult     INTEGER,                             -- largeur adulte en pot (cm)
  model           TEXT,                                -- variétés regroupées (ex. Euphorbia milii)
  variant_name    TEXT,                                -- nom de la variété (ex. Rouge)
  variant_of      INTEGER,                             -- plante de base (les variétés ne s'affichent pas en double dans le dictionnaire)
  swatch          TEXT,                                -- couleur de la pastille
  flower_color    TEXT,                                -- couleur des fleurs (3D)
  habit           TEXT,                                -- port : retombant | grimpant (vide = normal)
  cycle           TEXT,                                -- annuelle (non vivace) | vide = vivace
  succ_type       TEXT,                                -- famille de plante grasse : cactus | aloe | rosette | crassula | retombante | euphorbe | autre
  created_at      TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS pots (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  name            TEXT    NOT NULL,
  material        TEXT    NOT NULL DEFAULT 'terre cuite',
  model           TEXT,      -- modèle commun : les pots du même modèle = couleurs au choix
  color_name      TEXT,      -- nom de la couleur (ex. Vert sauge)
  category        TEXT    NOT NULL DEFAULT 'naturel',   -- naturel | unicolore | multicolore
  size            TEXT    NOT NULL DEFAULT 'moyen',     -- petit | moyen | grand
  diameter_cm     REAL,
  purchase_price  REAL    NOT NULL DEFAULT 0,
  stock_qty       INTEGER,                              -- NULL = sur commande / inconnu
  color           TEXT    NOT NULL DEFAULT '#c2673f',   -- couleur principale (aperçu)
  accent          TEXT    DEFAULT '#ffffff',            -- couleur du motif
  pattern         TEXT    DEFAULT 'none',               -- none | stripes | dots | waves | zigzag
  shape           TEXT    NOT NULL DEFAULT 'cone',      -- forme du pot (aperçu 3D)
  best_for        TEXT,
  has_drainage    INTEGER NOT NULL DEFAULT 1,
  image_url       TEXT,
  in_shop         INTEGER NOT NULL DEFAULT 1,
  created_at      TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- Prix de vente fixés à la main pour une combinaison plante + pot.
-- Si une combinaison n'est pas ici, le prix de vente est calculé automatiquement.
CREATE TABLE IF NOT EXISTS compositions (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  plant_id    INTEGER NOT NULL REFERENCES plants(id) ON DELETE CASCADE,
  pot_id      INTEGER NOT NULL REFERENCES pots(id)   ON DELETE CASCADE,
  sale_price  REAL    NOT NULL,
  label       TEXT,                 -- ex. "Version cadeau"
  featured    INTEGER NOT NULL DEFAULT 0, -- 1 = mise en avant côté client
  UNIQUE (plant_id, pot_id)
);

-- Photos réelles d'une composition plante + pot (prises par toi).
CREATE TABLE IF NOT EXISTS composition_photos (
  plant_id   INTEGER NOT NULL REFERENCES plants(id) ON DELETE CASCADE,
  pot_id     INTEGER NOT NULL REFERENCES pots(id)   ON DELETE CASCADE,
  image_url  TEXT    NOT NULL,
  PRIMARY KEY (plant_id, pot_id)
);

-- Comptes utilisateurs (email + mot de passe et/ou Google).
CREATE TABLE IF NOT EXISTS users (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  email          TEXT    NOT NULL UNIQUE COLLATE NOCASE,
  name           TEXT    NOT NULL,
  phone          TEXT,
  city           TEXT,
  address        TEXT,
  password_hash  TEXT,                   -- NULL si compte Google uniquement
  google_id      TEXT UNIQUE,
  avatar_url     TEXT,
  role           TEXT    NOT NULL DEFAULT 'client', -- client | admin
  is_blocked     INTEGER NOT NULL DEFAULT 0,
  login_count    INTEGER NOT NULL DEFAULT 0,
  last_login_at  TEXT,
  created_at     TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash  TEXT PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_agent  TEXT,
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id        INTEGER REFERENCES users(id) ON DELETE SET NULL,
  customer_name  TEXT NOT NULL,
  phone          TEXT NOT NULL,
  city           TEXT,
  note           TEXT,
  items          TEXT NOT NULL,      -- JSON : [{plant_id, pot_id, plant, pot, price, qty}]
  total          REAL NOT NULL,
  status         TEXT NOT NULL DEFAULT 'nouvelle', -- nouvelle | confirmée | livrée | annulée
  gift_wrap      INTEGER NOT NULL DEFAULT 0,
  gift_message   TEXT,
  delivery_date  TEXT,             -- jour de livraison souhaité par le client (AAAA-MM-JJ)
  payment_method TEXT NOT NULL DEFAULT 'livraison', -- livraison | flouci | konnect | d17
  payment_status TEXT NOT NULL DEFAULT 'a_payer',   -- a_payer | paye | echec
  payment_ref    TEXT,
  public_key     TEXT,             -- clé secrète pour la page de suivi du client
  cost_total     REAL,             -- coût réel au moment de la commande
  stock_applied  INTEGER NOT NULL DEFAULT 0,
  channel        TEXT NOT NULL DEFAULT 'site',
  email          TEXT,             -- pour prévenir le client (commande prête)
  ready_mail_at  TEXT,             -- date d'envoi de l'email « commande prête »  -- site | direct | facebook | instagram | whatsapp | autre
  created_at     TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Packs (plusieurs compositions vendues ensemble à un prix fixe)
CREATE TABLE IF NOT EXISTS packs (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  name         TEXT    NOT NULL,
  description  TEXT,
  price        REAL    NOT NULL,
  image_url    TEXT,
  active       INTEGER NOT NULL DEFAULT 1,
  pot_id       INTEGER REFERENCES pots(id) ON DELETE SET NULL, -- rempli = COUPE MIXTE (toutes les plantes dans ce pot)
  extra_cost   REAL    NOT NULL DEFAULT 0,  -- coupe : sable, gravier, déco en plus du terreau
  featured     INTEGER NOT NULL DEFAULT 0,
  stock_qty    INTEGER,           -- création déjà montée : pièces prêtes ; vide = préparée à la commande avec le stock des plantes
  created_at   TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS pack_items (
  pack_id   INTEGER NOT NULL REFERENCES packs(id)  ON DELETE CASCADE,
  plant_id  INTEGER NOT NULL REFERENCES plants(id) ON DELETE CASCADE,
  pot_id    INTEGER NOT NULL REFERENCES pots(id)   ON DELETE CASCADE,
  qty       INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (pack_id, plant_id, pot_id)
);

-- Avis clients (publiés seulement après ta validation)
CREATE TABLE IF NOT EXISTS reviews (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER REFERENCES users(id) ON DELETE CASCADE,
  plant_id    INTEGER REFERENCES plants(id) ON DELETE SET NULL,
  rating      INTEGER NOT NULL,
  comment     TEXT,
  image_url   TEXT,
  status      TEXT NOT NULL DEFAULT 'en_attente', -- en_attente | publie | refuse
  verified    INTEGER NOT NULL DEFAULT 0,          -- a acheté cette plante
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Achats et dépenses (caisse)
CREATE TABLE IF NOT EXISTS expenses (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  date         TEXT    NOT NULL,                 -- AAAA-MM-JJ
  category     TEXT    NOT NULL DEFAULT 'autre', -- plantes | pots | terreau | marbre | decoration | transport | emballage | publicite | autre
  description  TEXT,
  supplier     TEXT,
  plant_id     INTEGER REFERENCES plants(id) ON DELETE SET NULL,
  pot_id       INTEGER REFERENCES pots(id)   ON DELETE SET NULL,
  qty          REAL,
  unit         TEXT,                             -- kg | sac | pièce | L (matériaux)
  unit_price   REAL,
  amount       REAL    NOT NULL,
  stock_added  INTEGER NOT NULL DEFAULT 0,       -- 1 = le stock a été augmenté
  created_at   TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- Demandes de plantes absentes de la boutique (« La demander à FIORA »)
CREATE TABLE IF NOT EXISTS plant_requests (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  plant_id    INTEGER NOT NULL REFERENCES plants(id) ON DELETE CASCADE,
  occasion    TEXT,
  source      TEXT,
  visitor     TEXT,
  user_id     INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_plant_requests_plant ON plant_requests(plant_id);

-- Offre entreprises : demandes de devis
CREATE TABLE IF NOT EXISTS b2b_requests (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  company        TEXT NOT NULL,
  business_type  TEXT NOT NULL DEFAULT 'autre',
  contact_name   TEXT NOT NULL,
  phone          TEXT NOT NULL,
  email          TEXT,
  city           TEXT,
  space_size     TEXT,
  plants_count   INTEGER,
  light          TEXT,
  formula        TEXT,
  message        TEXT,
  status         TEXT NOT NULL DEFAULT 'nouveau',   -- nouveau | contacte | devis | signe | perdu
  admin_note     TEXT,
  monthly_price  REAL,                             -- montant mensuel du contrat signé
  user_id        INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at     TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at     TEXT NOT NULL DEFAULT (datetime('now'))
);
