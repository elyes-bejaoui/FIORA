import Database from 'libsql';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Sur Vercel, seul /tmp est inscriptible (et il est vidé souvent) : la vraie base est sur Turso.
export const IS_VERCEL = !!process.env.VERCEL;
export const REMOTE_DB_URL = process.env.TURSO_DATABASE_URL || '';
export const DATA_DIR = IS_VERCEL ? '/tmp/fiora-data' : path.resolve(__dirname, '../data');
export const UPLOAD_DIR = IS_VERCEL ? '/tmp/fiora-uploads' : path.resolve(__dirname, '../uploads');
export const DB_PATH = path.join(DATA_DIR, 'fiora.db');
export const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

/**
 * Ouvre la base :
 * - TURSO_DATABASE_URL défini → base Turso en ligne (production sur Vercel) ;
 * - sinon → fichier local server/data/fiora.db (développement sur ton PC).
 * Le schéma est appliqué par prepareDb() (app.js), pas ici.
 */
export function openDb() {
  if (REMOTE_DB_URL) {
    const db = new Database(REMOTE_DB_URL, { authToken: process.env.TURSO_AUTH_TOKEN });
    try { db.exec('PRAGMA foreign_keys = ON'); } catch {}
    return db;
  }
  const db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  return db;
}

export const readSchema = () => fs.readFileSync(SCHEMA_PATH, 'utf8');

export const DEFAULT_SETTINGS = {
  substrate_cost: '1.5',   // terreau + cailloux par pot (DT)
  overhead_pct: '10',      // transport + pertes (%)
  markup: '1.6',           // coefficient prix de vente conseillé = coût réel × markup
  labor_cost: '0',        // ton temps par composition (DT) : rempotage, décoration
  packaging_cost: '0',    // sachet, étiquette, papier par vente (DT)
  currency: 'DT',
  shop_name: 'FIORA',
};

export function getSettings(db) {
  const rows = db.prepare('SELECT key, value FROM settings').all();
  const s = { ...DEFAULT_SETTINGS };
  for (const r of rows) s[r.key] = r.value;
  return {
    substrate_cost: Number(s.substrate_cost),
    overhead_pct: Number(s.overhead_pct),
    markup: Number(s.markup),
    labor_cost: Number(s.labor_cost) || 0,
    packaging_cost: Number(s.packaging_cost) || 0,
    currency: s.currency,
    shop_name: s.shop_name,
  };
}
