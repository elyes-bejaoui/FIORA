// =====================================================================
// Achats, dépenses et caisse.
// - Un achat de plante ou de pot augmente le stock (et peut mettre à jour le prix d'achat).
// - Résultat net = argent encaissé − dépenses (sur la période).
// - Caisse = capital de départ + tout l'argent encaissé − toutes les dépenses.
// =====================================================================
import { Router } from '../http.js';

export const EXPENSE_CATEGORIES = ['plantes', 'pots', 'terreau', 'marbre', 'decoration', 'transport', 'emballage', 'publicite', 'autre'];
const r2 = (n) => Math.round((n || 0) * 100) / 100;

const SINCE = {
  month: "date('now', 'start of month')",
  '30': "date('now', '-30 days')",
  '90': "date('now', '-90 days')",
  year: "date('now', 'start of year')",
  all: "'1970-01-01'",
};

// Une commande compte dans la caisse quand l'argent est reçu :
// remise au client (payée en main propre) ou payée en ligne / D17.
const CASHED = "status != 'annulée' AND (status = 'livrée' OR payment_status = 'paye')";

export default function financeRoutes(db) {
  const r = Router();

  r.get('/expenses', (req, res) => {
    const since = SINCE[req.query.period] || SINCE.all;
    const rows = db
      .prepare(
        `SELECT e.*, p.name AS plant_name, p.emoji AS plant_emoji, po.name AS pot_name
         FROM expenses e LEFT JOIN plants p ON p.id = e.plant_id LEFT JOIN pots po ON po.id = e.pot_id
         WHERE e.date >= ${since} ORDER BY e.date DESC, e.id DESC LIMIT 500`
      )
      .all();
    const suppliers = db.prepare("SELECT DISTINCT supplier FROM expenses WHERE supplier IS NOT NULL AND supplier != '' ORDER BY supplier").all().map((x) => x.supplier);
    res.json({ expenses: rows, suppliers });
  });

  r.post('/expenses', (req, res) => {
    const b = req.body ?? {};
    const date = /^\d{4}-\d{2}-\d{2}$/.test(b.date || '') ? b.date : new Date().toISOString().slice(0, 10);
    const category = EXPENSE_CATEGORIES.includes(b.category) ? b.category : 'autre';
    const plantId = Number(b.plant_id) || null;
    const potId = Number(b.pot_id) || null;
    // Plantes / pots : quantité entière. Matériaux (marbre, terreau…) : quantité décimale possible (ex. 2,5 kg)
    const qty = plantId || potId ? Math.max(0, Math.round(Number(b.qty) || 0)) || null : Math.max(0, r2(Number(b.qty) || 0)) || null;
    const UNITS = ['kg', 'sac', 'pièce', 'L'];
    const unitLabel = !plantId && !potId && qty && UNITS.includes(b.unit) ? b.unit : null;
    let unit = b.unit_price === '' || b.unit_price == null ? null : Number(b.unit_price);
    let amount = b.amount === '' || b.amount == null ? null : Number(b.amount);
    if (unit == null && qty && amount != null && !plantId && !potId) unit = r2(amount / qty);
    if (amount == null && qty && unit != null) amount = qty * unit;
    if (!(amount >= 0)) return res.status(400).json({ error: 'Montant invalide' });
    if ((plantId || potId) && !qty) return res.status(400).json({ error: 'Indique la quantité achetée' });

    const id = db.transaction(() => {
      const stock = (plantId || potId) && b.add_stock !== false ? 1 : 0;
      const id = db
        .prepare(
          `INSERT INTO expenses (date, category, description, supplier, plant_id, pot_id, qty, unit, unit_price, amount, stock_added)
           VALUES (?,?,?,?,?,?,?,?,?,?,?)`
        )
        .run(date, category, (b.description || '').trim().slice(0, 300) || null, (b.supplier || '').trim().slice(0, 100) || null, plantId, potId, qty, unitLabel, unit, r2(amount), stock)
        .lastInsertRowid;
      if (stock && plantId) {
        db.prepare('UPDATE plants SET stock_qty = stock_qty + ?, in_shop = 1 WHERE id = ?').run(qty, plantId);
        if (b.update_price && unit != null) db.prepare('UPDATE plants SET purchase_price = ? WHERE id = ?').run(unit, plantId);
      }
      if (stock && potId) {
        // Un pot « sur commande » (stock vide) commence à être compté
        db.prepare('UPDATE pots SET stock_qty = COALESCE(stock_qty, 0) + ? WHERE id = ?').run(qty, potId);
        if (b.update_price && unit != null) db.prepare('UPDATE pots SET purchase_price = ? WHERE id = ?').run(unit, potId);
      }
      return id;
    })();
    res.status(201).json({ id });
  });

  r.delete('/expenses/:id', (req, res) => {
    const e = db.prepare('SELECT * FROM expenses WHERE id = ?').get(req.params.id);
    if (!e) return res.status(404).json({ error: 'Dépense introuvable' });
    db.transaction(() => {
      if (e.stock_added && e.plant_id) db.prepare('UPDATE plants SET stock_qty = MAX(0, stock_qty - ?) WHERE id = ?').run(e.qty, e.plant_id);
      if (e.stock_added && e.pot_id) db.prepare('UPDATE pots SET stock_qty = MAX(0, stock_qty - ?) WHERE id = ? AND stock_qty IS NOT NULL').run(e.qty, e.pot_id);
      db.prepare('DELETE FROM expenses WHERE id = ?').run(e.id);
    })();
    res.status(204).end();
  });

  /** Historique des prix d'achat d'une plante ou d'un pot. */
  r.get('/price-history', (req, res) => {
    const col = req.query.pot_id ? 'pot_id' : 'plant_id';
    const id = Number(req.query.pot_id || req.query.plant_id);
    res.json(
      db.prepare(`SELECT date, supplier, qty, unit_price, amount FROM expenses WHERE ${col} = ? AND unit_price IS NOT NULL ORDER BY date DESC`).all(id)
    );
  });

  /** Tableau de caisse. */
  r.get('/finance', (req, res) => {
    const period = String(req.query.period || 'month');
    const since = SINCE[period] || SINCE.month;
    const cashStart = Number(db.prepare("SELECT value FROM settings WHERE key = 'cash_start'").get()?.value || 0);

    const income = db.prepare(`SELECT COALESCE(SUM(total), 0) AS s, COUNT(*) AS n FROM orders WHERE ${CASHED} AND date(created_at) >= ${since}`).get();
    const spent = db.prepare(`SELECT COALESCE(SUM(amount), 0) AS s FROM expenses WHERE date >= ${since}`).get().s;
    const byCategory = db.prepare(`SELECT category, SUM(amount) AS total, COUNT(*) AS n FROM expenses WHERE date >= ${since} GROUP BY category ORDER BY total DESC`).all();

    const allIncome = db.prepare(`SELECT COALESCE(SUM(total), 0) AS s FROM orders WHERE ${CASHED}`).get().s;
    const allSpent = db.prepare('SELECT COALESCE(SUM(amount), 0) AS s FROM expenses').get().s;
    const pending = db.prepare("SELECT COALESCE(SUM(total), 0) AS s, COUNT(*) AS n FROM orders WHERE status IN ('nouvelle','confirmée','en_preparation','prete') AND payment_status != 'paye'").get();
    const stockValue =
      db.prepare('SELECT COALESCE(SUM(purchase_price * stock_qty), 0) AS s FROM plants').get().s +
      db.prepare('SELECT COALESCE(SUM(purchase_price * COALESCE(stock_qty, 0)), 0) AS s FROM pots').get().s;

    const months = db
      .prepare(
        `WITH RECURSIVE m(d) AS (SELECT date('now', 'start of month', '-11 months') UNION ALL SELECT date(d, '+1 month') FROM m WHERE d < date('now', 'start of month'))
         SELECT strftime('%Y-%m', d) AS month,
           (SELECT COALESCE(SUM(total), 0) FROM orders WHERE ${CASHED} AND strftime('%Y-%m', created_at) = strftime('%Y-%m', d)) AS income,
           (SELECT COALESCE(SUM(amount), 0) FROM expenses WHERE strftime('%Y-%m', date) = strftime('%Y-%m', d)) AS expenses
         FROM m`
      )
      .all()
      .filter((x) => x.income || x.expenses);

    res.json({
      period,
      income: r2(income.s),
      income_orders: income.n,
      expenses: r2(spent),
      net: r2(income.s - spent),
      by_category: byCategory.map((c) => ({ ...c, total: r2(c.total) })),
      cash_start: cashStart,
      cash: r2(cashStart + allIncome - allSpent),
      pending: r2(pending.s),
      pending_orders: pending.n,
      stock_value: r2(stockValue),
      months: months.map((m) => ({ ...m, income: r2(m.income), expenses: r2(m.expenses) })),
    });
  });

  return r;
}
