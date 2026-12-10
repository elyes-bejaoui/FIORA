import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DATA_DIR = path.resolve(__dirname, '../data');
export const UPLOAD_DIR = path.resolve(__dirname, '../uploads');
export const DB_PATH = path.join(DATA_DIR, 'fiora.db');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

export function openDb() {
  const db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  db.exec(schema);
  return db;
}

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
