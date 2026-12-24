'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import { Link } from '../router.jsx';
import { money, GAMMES, SIZES, availability, POT_CATEGORIES, PAYMENT_STATUS, PAYMENT_LABELS, MONTHS, siteUrl, STATUS_LABELS, CHANNELS, norm, fmtDay } from '../utils.js';
import ShareButton from '../components/Share.jsx';
import GiftCardPrint from '../components/GiftCardPrint.jsx';
import { PackCollage } from './ShareView.jsx';
import Modal from '../components/Modal.jsx';
import PotPreview, { CompositionImage, PlantThumb } from '../components/PotPreview.jsx';
import { PlantForm, PotForm, PhotoInput, PackForm } from '../components/AdminForms.jsx';
import { DemandTab, BusinessTab } from '../components/AdminDemand.jsx';

const TABS = [
  ['sales', '📈 Ventes'],
  ['finance', '💸 Achats & caisse'],
  ['combos', '💰 Combinaisons'],
  ['matrix', '🔢 Tableau croisé'],
  ['plants', '🌿 Plantes'],
  ['pots', '🏺 Pots'],
  ['packs', '🎁 Packs & coupes'],
  ['demand', '🔥 Plantes demandées'],
  ['business', '🏢 Entreprises'],
  ['settings', '⚙️ Réglages'],
];

// Menu de gauche : les onglets rangés par thème
const LABELS = { orders: '📦 Commandes', ...Object.fromEntries(TABS) };
const NAV_GROUPS = [
  { title: 'Suivi', items: ['orders', 'sales', 'finance'] },
  { title: 'Prix & marges', items: ['combos', 'matrix'] },
  { title: 'Catalogue', items: ['plants', 'pots', 'packs'] },
  { title: 'Clients', items: ['demand', 'business'] },
  { title: 'Boutique', items: ['settings'] },
];

export default function Costs() {
  return <CostsDashboard />;
}

// ---------- Alerte de stock : regroupée par plante, lisible d'un coup d'œil ----------
// Même calcul que le serveur (costParts dans server/src/pricing.js), pour les aperçus.
const signed = (n, cur) => `${n > 0 ? '+' : ''}${money(n, cur)}`; // une perte s'affiche « -3 », pas « +-3 »
const round2 = (n) => Math.round(n * 100) / 100;
function previewCost(plantPrice, potPrice, s) {
  const base = Number(plantPrice) + Number(potPrice) + Number(s.substrate_cost) + Number(s.packaging_cost || 0);
  return round2(base + round2((base * Number(s.overhead_pct)) / 100) + Number(s.labor_cost || 0));
}

function splitName(name) {
  // « Bougainvillier (rouge) » → Bougainvillier / rouge · « Croton 'Petra' » → Croton / Petra
  const m = name.match(/^(.*?)\s*(?:\((.+)\)|'(.+)'|—\s*(.+))\s*$/);
  if (!m) return [name.trim(), ''];
  return [m[1].trim(), (m[2] || m[3] || m[4] || '').trim()];
}

function groupStock(items, icon) {
  const map = new Map();
  for (const it of items) {
    const [base, variant] = splitName(it.name);
    if (!map.has(base)) map.set(base, { base, icon: it.emoji || icon, items: [] });
    map.get(base).items.push({ ...it, variant });
  }
  // les groupes avec le plus d'épuisés d'abord
  return [...map.values()].sort((a, b) => b.items.filter((x) => !x.stock_qty).length - a.items.filter((x) => !x.stock_qty).length || a.base.localeCompare(b.base));
}

function StockAlert({ low, onOpen }) {
  const [open, setOpen] = useState(() => {
    try { return localStorage.getItem('fiora-stock-open') !== '0'; } catch { return true; }
  });
  const [only, setOnly] = useState('all'); // all | out | low
  const all = [...low.plants, ...low.pots];
  if (!all.length) return null;
  const out = all.filter((x) => !x.stock_qty).length;
  const few = all.length - out;
  const toggle = () => {
    setOpen(!open);
    try { localStorage.setItem('fiora-stock-open', open ? '0' : '1'); } catch {}
  };
  const keep = (x) => only === 'all' || (only === 'out' ? !x.stock_qty : x.stock_qty > 0);
  const sections = [
    ['plants', '🌿 Plantes', groupStock(low.plants.filter(keep), '🌿')],
    ['pots', '🏺 Pots', groupStock(low.pots.filter(keep), '🏺')],
  ].filter(([, , g]) => g.length);

  return (
    <section className="stock-alert">
      <div className="stock-head">
        <strong>⚠️ Stock à surveiller</strong>
        <button className={only === 'out' ? 'stock-count out active' : 'stock-count out'} onClick={() => setOnly(only === 'out' ? 'all' : 'out')}>
          ● {out} épuisé{out > 1 ? 's' : ''}
        </button>
        {few > 0 && (
          <button className={only === 'low' ? 'stock-count low active' : 'stock-count low'} onClick={() => setOnly(only === 'low' ? 'all' : 'low')}>
            ● {few} presque fini{few > 1 ? 's' : ''} (≤ {low.threshold})
          </button>
        )}
        <button className="link-btn stock-toggle" onClick={toggle}>{open ? 'Réduire ▴' : 'Voir la liste ▾'}</button>
      </div>

      {open && (
        <div className="stock-sections">
          {sections.map(([key, title, groups]) => (
            <div key={key} className="stock-section">
              <div className="stock-section-title">
                <span>{title}</span>
                <button className="link-btn" onClick={() => onOpen(key)}>Gérer →</button>
              </div>
              <div className="stock-rows">
                {groups.map((g) => (
                  <div key={g.base} className="stock-row">
                    <span className="stock-name"><span className="stock-ico">{g.icon}</span>{g.base}</span>
                    <span className="stock-pills">
                      {g.items.map((it) => (
                        <span key={it.id} className={it.stock_qty ? 'stock-pill low' : 'stock-pill out'} title={it.name}>
                          {it.variant || (it.stock_qty ? 'reste' : 'épuisé')}
                          {it.stock_qty ? <b>{it.stock_qty}</b> : null}
                        </span>
                      ))}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function CostsDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('sales');
  const [editCombo, setEditCombo] = useState(null);

  const load = useCallback(() => {
    api.admin.overview().then(setData).catch((e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  if (error && !data) return <div className="notice danger">{error}</div>;
  if (!data) return <div className="loading">Calcul des coûts…</div>;
  const cur = data.settings.currency;

  return (
    <div>
      <section className="hero row">
        <div>
          <h1>Coûts & marges</h1>
          <p>
            Coût réel = plante + pot + {money(data.settings.substrate_cost, cur)} terreau/cailloux{data.settings.packaging_cost > 0 ? ` + ${money(data.settings.packaging_cost, cur)} emballage` : ''} + {data.settings.overhead_pct} % transport et pertes{data.settings.labor_cost > 0 ? ` + ${money(data.settings.labor_cost, cur)} de ton temps` : ''}. Bénéfice = prix de vente − coût réel.
          </p>
        </div>
        <div className="row-btns">
          <Link to="/publications" className="btn">📣 Publications</Link>
          <Link to="/etiquettes" className="btn">🏷️ Étiquettes QR</Link>
        </div>
      </section>

      <StockAlert low={data.low_stock} onOpen={(t) => setTab(t)} />

      <div className="stats">
        <Stat label="Plantes en stock" value={data.stats.plants_in_stock} />
        <Stat label="Valeur d’achat des plantes" value={money(data.stats.plant_stock_value, cur)} />
        <Stat label="Valeur des pots en stock" value={money(data.stats.pot_stock_value, cur)} />
        <Stat label="Bénéfice potentiel du stock" value={money(data.stats.potential_profit, cur)} accent />
        <Stat label="Nouvelles commandes" value={data.stats.new_orders} onClick={() => setTab('orders')} />
        <Stat label="Comptes clients" value={data.stats.users} />
      </div>

      <div className="costs-layout">
        <nav className="costs-nav" aria-label="Sections">
          {NAV_GROUPS.map((g) => (
            <div key={g.title} className="costs-nav-group">
              <h4>{g.title}</h4>
              {g.items.map((k) => {
                const [icon, ...rest] = LABELS[k].split(' ');
                return (
                  <button key={k} className={tab === k ? 'costs-nav-item active' : 'costs-nav-item'} onClick={() => setTab(k)}>
                    <span className="cn-icon">{icon}</span>
                    <span className="cn-label">{rest.join(' ')}</span>
                    {k === 'orders' && data.stats.new_orders > 0 && <span className="cn-count">{data.stats.new_orders}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="costs-main">
          {tab === 'sales' && <SalesTab currency={cur} />}
          {tab === 'orders' && <OrdersTab currency={cur} reload={load} data={data} />}
          {tab === 'finance' && <FinanceTab data={data} reload={load} />}
          {tab === 'packs' && <PacksTab data={data} reload={load} />}
          {tab === 'combos' && <CombosTab data={data} onEdit={setEditCombo} />}
          {tab === 'matrix' && <MatrixTab data={data} onEdit={setEditCombo} />}
          {tab === 'plants' && <PlantsTab data={data} reload={load} />}
          {tab === 'pots' && <PotsTab data={data} reload={load} />}
          {tab === 'demand' && <DemandTab data={data} reload={load} />}
          {tab === 'business' && <BusinessTab currency={cur} />}
          {tab === 'settings' && <SettingsTab data={data} reload={load} />}
        </div>
      </div>

      {editCombo && (
        <PriceModal
          combo={editCombo}
          data={data}
          onClose={() => { setEditCombo(null); load(); }}
          onSaved={() => { setEditCombo(null); load(); }}
        />
      )}
    </div>
  );
}

function Stat({ label, value, accent, onClick }) {
  return (
    <div className={`stat ${accent ? 'accent' : ''} ${onClick ? 'clickable' : ''}`} onClick={onClick}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

// ----------------------------------------------------------------------------
function CombosTab({ data, onEdit }) {
  const [plantFilter, setPlantFilter] = useState('');
  const [onlyCustom, setOnlyCustom] = useState(false);
  const [onlyStock, setOnlyStock] = useState(true);
  const [hideBadFit, setHideBadFit] = useState(true);
  const [sort, setSort] = useState('profit');
  const cur = data.settings.currency;
  const stock = useMemo(() => new Map(data.plants.map((p) => [p.id, p.stock_qty])), [data]);

  const rows = useMemo(() => {
    let r = data.combos.filter(
      (c) =>
        (!plantFilter || c.plant_id === Number(plantFilter)) &&
        (!onlyCustom || c.is_custom_price) &&
        (!onlyStock || stock.get(c.plant_id) > 0) &&
        (!hideBadFit || c.fit.level !== 'attention')
    );
    const key = { profit: (c) => -c.profit, margin: (c) => -c.margin_pct, cost: (c) => c.cost, price: (c) => -c.price, name: (c) => c.plant_name }[sort];
    return [...r].sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0));
  }, [data, plantFilter, onlyCustom, onlyStock, hideBadFit, sort, stock]);

  return (
    <section>
      <div className="filters">
        <select value={plantFilter} onChange={(e) => setPlantFilter(e.target.value)}>
          <option value="">Toutes les plantes</option>
          {data.plants.filter((p) => p.in_shop).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="profit">Trier : bénéfice ↓</option>
          <option value="margin">Trier : marge % ↓</option>
          <option value="price">Trier : prix de vente ↓</option>
          <option value="cost">Trier : coût ↑</option>
          <option value="name">Trier : nom</option>
        </select>
        <label className="toggle"><input type="checkbox" checked={onlyStock} onChange={(e) => setOnlyStock(e.target.checked)} /> En stock</label>
        <label className="toggle"><input type="checkbox" checked={hideBadFit} onChange={(e) => setHideBadFit(e.target.checked)} /> Tailles adaptées</label>
        <label className="toggle"><input type="checkbox" checked={onlyCustom} onChange={(e) => setOnlyCustom(e.target.checked)} /> Mes prix fixés</label>
      </div>
      <p className="muted small">{rows.length} combinaisons. Prix en <span className="tag tag-auto">auto</span> = coût × {data.settings.markup} arrondi ; clique sur une ligne pour fixer ton prix.</p>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Plante</th><th>Pot</th><th className="num">Plante</th><th className="num">Pot</th>
              <th className="num">Coût réel</th><th className="num">Prix de vente</th><th className="num">Bénéfice</th><th className="num">Marge</th><th>Taille</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={`${c.plant_id}-${c.pot_id}`} onClick={() => onEdit(c)} className="clickable">
                <td><strong>{c.plant_name}</strong> {c.image_url && '📷'} {c.gamme && <span className={`tag ${GAMMES[c.gamme]?.cls}`}>{GAMMES[c.gamme]?.label}</span>}</td>
                <td>{c.pot_name}</td>
                <td className="num">{money(c.plant_price, '')}</td>
                <td className="num">{money(c.pot_price, '')}</td>
                <td className="num">{money(c.cost, cur)}</td>
                <td className="num">
                  <strong>{money(c.price, cur)}</strong>{' '}
                  {c.is_custom_price ? (c.label ? <span className="tag tag-premium">{c.label}</span> : null) : <span className="tag tag-auto">auto</span>}
                </td>
                <td className={`num ${c.profit < 0 ? 'neg' : 'pos'}`}>{money(c.profit, cur)}</td>
                <td className="num">{c.margin_pct} %</td>
                <td><span className={`dot ${c.fit.level}`} title={c.fit.label} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

// ----------------------------------------------------------------------------
const MARGIN_LEVELS = [
  { min: 45, cls: 'm-top', label: '≥ 45 % excellente' },
  { min: 30, cls: 'm-good', label: '30–45 % bonne' },
  { min: 15, cls: 'm-low', label: '15–30 % faible' },
  { min: -Infinity, cls: 'm-bad', label: '< 15 % à revoir' },
];
const marginLevel = (m) => MARGIN_LEVELS.find((l) => m >= l.min);
const POT_CAT_ICON = { naturel: '🟤', unicolore: '🔵', multicolore: '🎨' };

function MatrixTab({ data, onEdit }) {
  const cur = data.settings.currency;
  const [mode, setMode] = useState('profit');
  const [onlyStock, setOnlyStock] = useState(true);
  const [onlyFit, setOnlyFit] = useState(false);
  const [q, setQ] = useState('');
  const plants = data.plants.filter((p) => p.in_shop && (!onlyStock || p.stock_qty > 0) && norm(p.name).includes(norm(q)));
  const pots = data.pots.filter((p) => p.in_shop);
  const byKey = useMemo(() => new Map(data.combos.map((c) => [`${c.plant_id}-${c.pot_id}`, c])), [data]);
  const get = (pl, po) => byKey.get(`${pl}-${po}`);

  // Meilleur pot (bénéfice max parmi les tailles adaptées) pour chaque plante
  const best = (pl) =>
    pots
      .map((po) => get(pl.id, po.id))
      .filter((c) => c && c.fit.level !== 'attention')
      .sort((a, b) => b.profit - a.profit)[0];
  const potential = plants.reduce((s, pl) => s + (best(pl)?.profit || 0) * Math.max(0, pl.stock_qty), 0);

  const main = (c) => (mode === 'profit' ? signed(c.profit, '') : mode === 'margin' ? `${c.margin_pct} %` : money(c.price, ''));
  const sub = (c) => (mode === 'profit' ? `${money(c.price, cur)} · ${c.margin_pct} %` : mode === 'margin' ? signed(c.profit, cur) : `${signed(c.profit, '')} · ${c.margin_pct} %`);

  return (
    <section>
      <div className="mx-toolbar">
        <div className="segmented">
          {[['profit', '💰 Bénéfice'], ['margin', '📊 Marge %'], ['price', '🏷️ Prix de vente']].map(([k, l]) => (
            <button key={k} className={mode === k ? 'on' : ''} onClick={() => setMode(k)}>{l}</button>
          ))}
        </div>
        <input type="search" placeholder="🔍 Plante…" value={q} onChange={(e) => setQ(e.target.value)} className="mx-search" />
        <label className="toggle"><input type="checkbox" checked={onlyStock} onChange={(e) => setOnlyStock(e.target.checked)} /> En stock</label>
        <label className="toggle"><input type="checkbox" checked={onlyFit} onChange={(e) => setOnlyFit(e.target.checked)} /> Masquer les tailles déconseillées</label>
      </div>

      <div className="mx-summary">
        <div><span>💡 Si tu vends tout ton stock dans le meilleur pot</span><strong>{signed(potential, cur)}</strong></div>
        <div className="mx-legend">
          {MARGIN_LEVELS.map((l) => <span key={l.cls}><i className={l.cls} /> {l.label}</span>)}
          <span><b className="mx-star">⭐</b> meilleur pot</span>
          <span><b className="mx-pen">✏️</b> ton prix</span>
          <span><i className="m-badfit" /> taille déconseillée</span>
        </div>
      </div>

      <div className="table-wrap mx-wrap">
        <table className="mx">
          <thead>
            <tr>
              <th className="mx-corner">Plante \ Pot</th>
              {pots.map((po) => (
                <th key={po.id} className="mx-pot">
                  <PotPreview pot={po} showPlant={false} height={46} />
                  <div className="mx-pot-name">{POT_CAT_ICON[po.category] || ''} {po.name}</div>
                  <div className="mx-chips">
                    <span className="chip-mini">{money(po.purchase_price, cur)}</span>
                    <span className="chip-mini">{SIZES[po.size]}</span>
                    {po.stock_qty != null && <span className={`chip-mini ${po.stock_qty <= 0 ? 'danger' : ''}`}>📦 {po.stock_qty}</span>}
                  </div>
                </th>
              ))}
              <th className="mx-pot mx-best-head">⭐ Meilleur choix</th>
            </tr>
          </thead>
          <tbody>
            {plants.map((pl) => {
              const b = best(pl);
              return (
                <tr key={pl.id}>
                  <th className="mx-plant"><div className="mx-plant-in">
                    <PlantThumb plant={pl} size={40} />
                    <div>
                      <strong>{pl.name}</strong>
                      <div className="mx-chips">
                        <span className="chip-mini">achat {money(pl.purchase_price, cur)}</span>
                        <span className={`chip-mini ${pl.stock_qty <= 0 ? 'danger' : pl.stock_qty <= 1 ? 'warn' : 'ok'}`}>📦 {pl.stock_qty}</span>
                      </div>
                    </div>
                  </div></th>
                  {pots.map((po) => {
                    const c = get(pl.id, po.id);
                    if (!c) return <td key={po.id} />;
                    const bad = c.fit.level === 'attention';
                    if (bad && onlyFit) return <td key={po.id} className="mx-cell mx-hidden">—</td>;
                    const isBest = b && c.pot_id === b.pot_id;
                    return (
                      <td
                        key={po.id}
                        className={`mx-cell ${marginLevel(c.margin_pct).cls} ${bad ? 'm-badfit' : ''} ${isBest ? 'mx-isbest' : ''}`}
                        onClick={() => onEdit(c)}
                        title={`Coût réel ${money(c.cost, cur)} · vente ${money(c.price, cur)} · bénéfice ${money(c.profit, cur)} (${c.margin_pct} %) — ${c.fit.label}`}
                      >
                        {isBest && <b className="mx-star">⭐</b>}
                        {c.is_custom_price && <b className="mx-pen" title="Prix fixé par toi">✏️</b>}
                        <strong className={c.profit < 0 ? 'neg' : ''}>{main(c)}</strong>
                        <span>{sub(c)}</span>
                      </td>
                    );
                  })}
                  <td className="mx-best">
                    {b ? (
                      <>
                        <strong>{b.pot_name}</strong>
                        <span>{signed(b.profit, cur)} / vente</span>
                        {pl.stock_qty > 0 && <span className="muted">× {pl.stock_qty} = {signed(b.profit * pl.stock_qty, cur)}</span>}
                      </>
                    ) : '—'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="muted small">Clique sur une case pour voir le détail du coût et fixer ton prix. Le bénéfice = prix de vente − coût réel (plante + pot + terreau + emballage + frais + ton temps).</p>
    </section>
  );
}

// ----------------------------------------------------------------------------
function PriceModal({ combo, data, onClose, onSaved }) {
  const cur = data.settings.currency;
  const [price, setPrice] = useState(combo.price);
  const [label, setLabel] = useState(combo.label || '');
  const [featured, setFeatured] = useState(combo.featured);
  const [photo, setPhoto] = useState(combo.image_url);
  const [error, setError] = useState('');
  const plant = data.plants.find((p) => p.id === combo.plant_id);
  const pot = data.pots.find((p) => p.id === combo.pot_id);
  const profit = Math.round((Number(price) - combo.cost) * 100) / 100;
  const s = data.settings;
  const parts = combo.cost_parts || { plant: combo.plant_price, pot: combo.pot_price, substrate: s.substrate_cost, packaging: 0, overhead: combo.cost - combo.plant_price - combo.pot_price - s.substrate_cost, labor: 0 };
  const margin = Number(price) > 0 ? Math.round((profit / Number(price)) * 100) : 0;
  const forMargin = (m) => Math.ceil(combo.cost / (1 - m / 100));
  const stockQty = plant?.stock_qty || 0;

  const save = async () => {
    try {
      await api.admin.setPrice({ plant_id: combo.plant_id, pot_id: combo.pot_id, sale_price: Number(price), label, featured });
      onSaved();
    } catch (e) {
      setError(e.message);
    }
  };
  const reset = async () => {
    await api.admin.resetPrice(combo.plant_id, combo.pot_id);
    onSaved();
  };

  return (
    <Modal title={`${combo.plant_name} + ${combo.pot_name}`} onClose={onClose}>
      <div className="price-modal">
        <CompositionImage combo={{ image_url: photo }} plant={plant} pot={pot} height={150} />
        <table className="breakdown">
          <tbody>
            <tr><td>🌿 Plante</td><td className="num">{money(parts.plant, cur)}</td></tr>
            <tr><td>🏺 Pot</td><td className="num">{money(parts.pot, cur)}</td></tr>
            <tr><td>🪨 Terreau + cailloux</td><td className="num">{money(parts.substrate, cur)}</td></tr>
            {parts.packaging > 0 && <tr><td>🛍️ Emballage</td><td className="num">{money(parts.packaging, cur)}</td></tr>}
            <tr><td>🚚 Transport & pertes ({s.overhead_pct} %)</td><td className="num">{money(parts.overhead, cur)}</td></tr>
            {parts.labor > 0 && <tr><td>🧑‍🌾 Ton temps</td><td className="num">{money(parts.labor, cur)}</td></tr>}
            <tr className="total"><td>Coût réel</td><td className="num">{money(combo.cost, cur)}</td></tr>
          </tbody>
        </table>
      </div>
      <div className="form">
        <label>Prix de vente ({cur})<input type="number" min="0" step="0.5" value={price} onChange={(e) => setPrice(e.target.value)} /></label>
        <div className="quick-prices">
          <span className="muted small">Prix rapide :</span>
          {[
            ['Sans perte', combo.break_even ?? Math.ceil(combo.cost)],
            ['Marge 30 %', forMargin(30)],
            ['Marge 40 %', forMargin(40)],
            ['Marge 50 %', forMargin(50)],
            [`Auto ×${s.markup}`, combo.auto_price ?? Math.ceil(combo.cost * s.markup)],
          ].map(([l, v]) => (
            <button type="button" key={l} className={`chip ${Number(price) === v ? 'active' : ''}`} onClick={() => setPrice(v)}>{l} · {money(v, '')}</button>
          ))}
        </div>
        <div className={`profit-box ${profit < 0 ? 'neg' : margin < 15 ? 'low' : 'ok'}`}>
          <div><span>Bénéfice / vente</span><strong>{profit >= 0 ? '+' : ''}{money(profit, cur)}</strong></div>
          <div><span>Marge sur le prix</span><strong>{margin} %</strong></div>
          <div><span>Coefficient</span><strong>×{combo.cost > 0 ? (Number(price) / combo.cost).toFixed(2) : '—'}</strong></div>
          {stockQty > 0 && <div><span>Si tu vends tes {stockQty}</span><strong>{signed(profit * stockQty, cur)}</strong></div>}
        </div>
        {profit < 0 && <div className="notice danger">⚠️ Tu vends à perte : il faut au moins {money(combo.break_even ?? Math.ceil(combo.cost), cur)}.</div>}
        <label>Étiquette (optionnel)<input placeholder="Idée cadeau, Premium, Été…" value={label} onChange={(e) => setLabel(e.target.value)} /></label>
        <label className="toggle"><input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} /> Mettre en avant dans « coups de cœur »</label>
        <p className="muted small">{combo.fit.label}</p>
        <div>
          <strong className="small">📷 Photo réelle de cette composition</strong>
          <p className="muted small">Prends en photo ta plante rempotée dans ce pot : les clients la verront à la place de l’illustration.</p>
          <PhotoInput
            value={photo}
            onChange={async (url) => {
              setPhoto(url);
              await api.admin.setCompositionPhoto(combo.plant_id, combo.pot_id, url);
            }}
          />
        </div>
        {error && <div className="notice danger">{error}</div>}
        <div className="row-btns">
          <Link className="btn" to={`/publications?plant=${combo.plant_id}&pot=${combo.pot_id}`}>📣 Publication</Link>
          <ShareButton url={`${siteUrl(s.public_url)}/c/${combo.plant_id}/${combo.pot_id}`} title={`${combo.plant_name} en pot « ${combo.pot_name} » — ${money(Number(price), cur)} | FIORA`} />
          {combo.is_custom_price && <button className="btn ghost" onClick={reset}>Revenir au prix auto</button>}
          <button className="btn primary" onClick={save}>Enregistrer ce prix</button>
        </div>
      </div>
    </Modal>
  );
}

// ----------------------------------------------------------------------------
function PlantsTab({ data, reload }) {
  const [editing, setEditing] = useState(null);
  const cur = data.settings.currency;
  const del = async (p) => {
    if (!confirm(`Supprimer « ${p.name} » et ses prix fixés ?`)) return;
    await api.admin.deletePlant(p.id);
    reload();
  };
  return (
    <section>
      <div className="row-btns end">
        <PhotoRefresh reload={reload} />
        <button className="btn primary" onClick={() => setEditing({})}>+ Ajouter une plante</button>
      </div>
      <p className="muted small">Clique sur une photo pour la remplacer par ta propre photo réelle. Sans photo à toi, l’app utilise une photo de Wikipédia.</p>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr><th>Photo</th><th>Plante</th><th>Gamme</th><th>Taille</th><th className="num">Prix d’achat</th><th className="num">Stock</th><th className="num">Valeur</th><th>Boutique</th><th></th></tr>
          </thead>
          <tbody>
            {data.plants.map((p) => (
              <tr key={p.id}>
                <td><QuickPhoto plant={p} reload={reload} /></td>
                <td><strong>{p.name}</strong>{p.image_url ? <span className="badge ok small">ta photo</span> : null}</td>
                <td><span className={`tag ${GAMMES[p.gamme]?.cls}`}>{GAMMES[p.gamme]?.label}</span></td>
                <td>{SIZES[p.size]}</td>
                <td className="num">{money(p.purchase_price, cur)}</td>
                <td className="num"><span className={`badge ${availability(p.stock_qty).cls}`}>{p.stock_qty}</span></td>
                <td className="num">{money(p.purchase_price * p.stock_qty, cur)}</td>
                <td>{p.in_shop ? '✅' : '—'}</td>
                <td className="actions">
                  <button className="icon-btn" onClick={() => setEditing(p)} title="Modifier">✏️</button>
                  <button className="icon-btn" onClick={() => del(p)} title="Supprimer">🗑️</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editing && <PlantForm plant={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
    </section>
  );
}

function PotsTab({ data, reload }) {
  const [editing, setEditing] = useState(null);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const cur = data.settings.currency;
  const del = async (p) => {
    if (!confirm(`Supprimer « ${p.name} » ?`)) return;
    await api.admin.deletePot(p.id);
    reload();
  };
  const nq = norm(q);
  const list = data.pots.filter((p) => (!cat || p.category === cat) && (!nq || norm(p.name).includes(nq)));
  return (
    <section>
      <div className="potc-toolbar">
        <input type="search" placeholder="🔍 Rechercher un pot…" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="potc-filters">
          <button className={!cat ? 'on' : ''} onClick={() => setCat('')}>Tous <span>{data.pots.length}</span></button>
          {Object.entries(POT_CATEGORIES).map(([k, v]) => {
            const n = data.pots.filter((p) => p.category === k).length;
            return n ? <button key={k} className={cat === k ? 'on' : ''} onClick={() => setCat(k)}>{v.icon} {v.label} <span>{n}</span></button> : null;
          })}
        </div>
        <button className="btn primary" onClick={() => setEditing({})}>+ Ajouter un pot</button>
      </div>
      <div className="potc-grid">
        {list.map((p) => {
          const [model, variant] = p.name.split(/\s+[—–]\s+/);
          const av = availability(p.stock_qty);
          return (
            <article key={p.id} className={`potc${p.in_shop ? '' : ' hidden'}`}>
              <div className="potc-visual">
                {p.image_url ? <img src={p.image_url} alt={p.name} /> : <PotPreview pot={p} showPlant={false} fit height={120} />}
                <span className="potc-cat">{POT_CATEGORIES[p.category]?.icon} {POT_CATEGORIES[p.category]?.label}</span>
                <span className={`potc-stock ${av.cls}`}>{av.label}</span>
              </div>
              <div className="potc-body">
                <strong className="potc-name">{model}</strong>
                {variant && <span className="potc-variant"><i style={{ background: p.color }} />{variant}</span>}
                <div className="potc-chips">
                  {SIZES[p.size] && <span>📐 {SIZES[p.size]}</span>}
                  {p.diameter_cm ? <span>Ø {p.diameter_cm} cm</span> : null}
                  {p.material && <span>{p.material}</span>}
                  {!p.has_drainage && <span className="warn">⚠️ Sans trou</span>}
                  {!p.in_shop && <span className="warn">Masqué</span>}
                </div>
              </div>
              <div className="potc-foot">
                <div className="potc-price"><small>Prix d’achat</small><strong>{money(p.purchase_price, cur)}</strong></div>
                <button className="potc-btn" onClick={() => setEditing(p)} title="Modifier" aria-label="Modifier">
                  <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 20h4L19 9l-4-4L4 16v4Z" /><path d="m13.5 6.5 4 4" /></svg>
                </button>
                <button className="potc-btn del" onClick={() => del(p)} title="Supprimer" aria-label="Supprimer">
                  <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>
                </button>
              </div>
            </article>
          );
        })}
        {list.length === 0 && <p className="muted">Aucun pot trouvé.</p>}
      </div>
      {editing && <PotForm pot={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
    </section>
  );
}

// ----------------------------------------------------------------------------
const STATUS = ['nouvelle', 'confirmée', 'en_preparation', 'prete', 'livrée', 'annulée'];

export function OrdersTab({ currency, reload, data }) {
  const [orders, setOrders] = useState(null);
  const [filter, setFilter] = useState('actives');
  const [manual, setManual] = useState(false);
  const [mailMsg, setMailMsg] = useState(null);
  const [card, setCard] = useState(null); // carte cadeau à imprimer
  const load = () => api.admin.orders().then(setOrders);
  useEffect(() => { load(); }, []);
  if (!orders) return <div className="loading">Chargement…</div>;

  const showMail = (o, mail) => {
    if (!mail) return;
    setMailMsg({
      id: o.id,
      cls: mail.sent ? 'ok' : mail.error ? 'danger' : 'warn',
      text: mail.sent ? `📧 Email « commande prête » envoyé à ${mail.to}` : mail.error ? `📧 Email non envoyé (${mail.to}) : ${mail.error}` : `📧 Pas d’email envoyé : ${mail.reason}`,
    });
  };
  const change = async (o, patch) => {
    if (patch.status) showMail(o, (await api.admin.setOrderStatus(o.id, patch.status)).mail);
    if (patch.payment_status) await api.admin.setPaymentStatus(o.id, patch.payment_status);
    await load();
    reload();
  };
  const list = orders.filter((o) => (filter === 'actives' ? ['nouvelle', 'confirmée', 'en_preparation', 'prete'].includes(o.status) : filter === 'toutes' ? true : o.status === filter));
  return (
    <>
      <div className="manual-cta">
        <div>
          <strong>Tu as vendu une plante en direct ?</strong>
          <p className="muted small">Enregistre-la ici (date, plante, pot, prix réel) : elle compte dans tes ventes et le stock se met à jour.</p>
        </div>
        <button className="btn primary" onClick={() => setManual(true)}>+ Enregistrer une vente directe</button>
      </div>
      {card && <GiftCardPrint key={card.n} message={card.message} onDone={() => setCard(null)} />}
      {manual && <ManualSaleForm data={data} onClose={() => setManual(false)} onSaved={async () => { setManual(false); setFilter('toutes'); await load(); reload(); }} />}
      <div className="filters">
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="actives">À traiter (nouvelles, confirmées, en préparation, prêtes)</option>
          <option value="toutes">Toutes</option>
          {STATUS.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
        </select>
        <span className="muted small">Le stock baisse automatiquement quand une commande passe en « confirmée » (puis en préparation, prête, vendue), et revient si elle est annulée.</span>
      </div>
      <div className="orders">
        {list.map((o) => {
          const pay = PAYMENT_STATUS[o.payment_status];
          return (
            <div key={o.id} className={`order status-${o.status}`}>
              <div className="order-head">
                <strong>N°{o.id} · {o.customer_name}</strong>
                <select value={o.status} onChange={(e) => change(o, { status: e.target.value })}>
                  {STATUS.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
                </select>
              </div>
              <div className="muted small">
                {new Date(o.created_at + 'Z').toLocaleString('fr-FR')} · <a href={`tel:${o.phone}`}>{o.phone}</a>{o.city ? ` · ${o.city}` : ''}
                {o.email ? ` · 📧 ${o.email}` : o.user_email ? ` · 👤 ${o.user_email}` : ''}
                {o.channel && o.channel !== 'site' ? ` · ${CHANNELS[o.channel] || o.channel}` : ''}
              </div>
              <ul>
                {o.items.map((l, i) => (
                  <li key={i}>{l.qty} × {l.type === 'pack' ? `🎁 ${l.plant} (${l.pot})` : `${l.plant} + ${l.pot}`} — {money(l.price, currency)}</li>
                ))}
              </ul>
              {mailMsg?.id === o.id && <div className={`notice small ${mailMsg.cls}`}>{mailMsg.text}</div>}
              {o.status === 'prete' && (
                <p className="small">
                  {o.ready_mail_at ? `📧 Client prévenu le ${new Date(o.ready_mail_at + 'Z').toLocaleString('fr-FR')}` : '📧 Client pas encore prévenu par email'}{' '}
                  {(o.email || o.user_email) && (
                    <button className="linklike" onClick={async () => { showMail(o, (await api.admin.notifyReady(o.id)).mail); load(); }}>
                      {o.ready_mail_at ? 'Renvoyer l’email' : 'Envoyer l’email'}
                    </button>
                  )}
                </p>
              )}
              {o.delivery_date && <p><span className="badge warn">📅 À livrer le {fmtDay(o.delivery_date, 'fr-FR')}</span></p>}
              {o.gift_wrap ? <p className="small gift-line">🎁 Emballage cadeau{o.gift_message ? ` — carte : « ${o.gift_message} »` : ', sans message'}</p> : null}
              {o.gift_message && <button className="btn small-btn" onClick={() => setCard({ message: o.gift_message, n: Date.now() })}>🖨️ Imprimer la carte</button>}
              {o.note && <p className="small">💬 {o.note}</p>}
              <div className="order-foot">
                <strong>Total : {money(o.total, currency)}</strong>
                {o.cost_total != null && <span className="muted small">bénéfice {money(o.total - o.cost_total, currency)}</span>}
                <span className="small">
                  {PAYMENT_LABELS[o.payment_method] || o.payment_method} ·{' '}
                  <select value={o.payment_status} onChange={(e) => change(o, { payment_status: e.target.value })} className={`pay-select ${pay?.cls}`}>
                    {Object.entries(PAYMENT_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                  </select>
                </span>
              </div>
            </div>
          );
        })}
        {!list.length && <p className="muted">Aucune commande dans ce filtre.</p>}
      </div>
    </>
  );
}

// ----------------------------------------------------------------------------
function SettingsTab({ data, reload }) {
  const [s, setS] = useState(data.settings);
  const [msg, setMsg] = useState('');
  const [sim, setSim] = useState({ plant: 10, pot: 8 });
  const simCost = previewCost(sim.plant, sim.pot, s);
  const simPrice = Math.ceil(simCost * Number(s.markup));

  const save = async (e) => {
    e.preventDefault();
    try {
      await api.admin.saveSettings(s);
      setMsg('✓ Réglages enregistrés, tous les coûts sont recalculés.');
      reload();
    } catch (err) {
      setMsg(err.message);
    }
  };

  return (
    <div className="settings-grid">
      <form className="preview-card form" onSubmit={save}>
        <h3>Paramètres de calcul</h3>
        <label>Terreau + cailloux par pot ({s.currency})<input type="number" step="0.1" min="0" value={s.substrate_cost} onChange={(e) => setS({ ...s, substrate_cost: e.target.value })} /></label>
        <label>Transport et pertes (%)<input type="number" step="1" min="0" value={s.overhead_pct} onChange={(e) => setS({ ...s, overhead_pct: e.target.value })} /></label>
        <label>Emballage par vente : sachet, étiquette ({s.currency})<input type="number" step="0.1" min="0" value={s.packaging_cost ?? 0} onChange={(e) => setS({ ...s, packaging_cost: e.target.value })} /></label>
        <label>Ton temps par composition : rempotage, déco ({s.currency})<input type="number" step="0.5" min="0" value={s.labor_cost ?? 0} onChange={(e) => setS({ ...s, labor_cost: e.target.value })} /></label>
        <p className="muted small">Mets une valeur à ton temps (ex. 2 DT) : ton bénéfice affiché sera le vrai bénéfice, après t’être « payé ».</p>
        <label>Coefficient du prix auto (prix = coût × …)<input type="number" step="0.05" min="1" value={s.markup} onChange={(e) => setS({ ...s, markup: e.target.value })} /></label>
        <label>Nom de la boutique<input value={s.shop_name} onChange={(e) => setS({ ...s, shop_name: e.target.value })} /></label>
        <h3>🎁 Emballage cadeau</h3>
        <label>Prix pour le client ({s.currency})<input type="number" step="0.5" min="0" value={s.gift_price} onChange={(e) => setS({ ...s, gift_price: e.target.value })} /></label>
        <label>Ce qu’il te coûte (papier, ruban, carte)<input type="number" step="0.1" min="0" value={s.gift_cost} onChange={(e) => setS({ ...s, gift_cost: e.target.value })} /></label>
        <h3>📦 Stock et liens</h3>
        <label>Alerte quand il reste … plante(s) ou moins<input type="number" min="0" value={s.low_stock} onChange={(e) => setS({ ...s, low_stock: e.target.value })} /></label>
        <label>Adresse du site en ligne (liens de partage et QR codes)<input type="url" placeholder="https://fiora.tn" value={s.public_url} onChange={(e) => setS({ ...s, public_url: e.target.value })} /></label>
        <MailTest />
        <h3>📣 Réseaux (page d’accueil)</h3>
        <label>Lien de ta page Facebook FIORA<input type="url" placeholder="https://facebook.com/…" value={s.facebook_url || ''} onChange={(e) => setS({ ...s, facebook_url: e.target.value })} /></label>
        <label>Lien Instagram<input type="url" placeholder="https://instagram.com/…" value={s.instagram_url || ''} onChange={(e) => setS({ ...s, instagram_url: e.target.value })} /></label>
        <h3>🏢 Offre entreprises (page /entreprises)</h3>
        <p className="muted small">Texte libre affiché sous chaque formule, par ex. « dès 60 DT / mois ». Laisse vide pour afficher « Sur devis ».</p>
        <label>Formule Essentiel<input value={s.b2b_price_essentiel || ''} placeholder="Sur devis" onChange={(e) => setS({ ...s, b2b_price_essentiel: e.target.value })} /></label>
        <label>Formule Confort<input value={s.b2b_price_confort || ''} placeholder="Sur devis" onChange={(e) => setS({ ...s, b2b_price_confort: e.target.value })} /></label>
        <label>Formule Premium<input value={s.b2b_price_premium || ''} placeholder="Sur devis" onChange={(e) => setS({ ...s, b2b_price_premium: e.target.value })} /></label>
        <label>Zone d’intervention<input value={s.b2b_zone || ''} onChange={(e) => setS({ ...s, b2b_zone: e.target.value })} /></label>
        <button className="btn primary">Enregistrer</button>
        {msg && <p className="small">{msg}</p>}
      </form>

      <div className="preview-card form">
        <h3>🧮 Simulateur avant achat</h3>
        <p className="muted small">Tu hésites à acheter une nouvelle plante ? Entre son prix et celui du pot.</p>
        <label>Prix de la plante<input type="number" min="0" value={sim.plant} onChange={(e) => setSim({ ...sim, plant: e.target.value })} /></label>
        <label>Prix du pot<input type="number" min="0" value={sim.pot} onChange={(e) => setSim({ ...sim, pot: e.target.value })} /></label>
        <div className="notice ok">
          Coût réel : <strong>{money(simCost, s.currency)}</strong><br />
          Prix conseillé : <strong>{money(simPrice, s.currency)}</strong> → bénéfice {money(simPrice - simCost, s.currency)}
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------------
function QuickPhoto({ plant, reload }) {
  const [busy, setBusy] = useState(false);
  return (
    <label className="quick-photo" title="Ajouter / changer ta photo réelle">
      <PlantThumb plant={plant} size={46} />
      {busy && <span className="busy">…</span>}
      <input
        type="file"
        accept="image/*"
        hidden
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          setBusy(true);
          try {
            const { url } = await api.admin.upload(f);
            await api.admin.savePlant({ id: plant.id, image_url: url });
            reload();
          } catch (err) {
            alert(err.message);
          } finally {
            setBusy(false);
          }
        }}
      />
    </label>
  );
}

function PhotoRefresh({ reload }) {
  const [state, setState] = useState('');
  return (
    <>
      <button
        className="btn"
        disabled={state === 'busy'}
        onClick={async () => {
          setState('busy');
          try {
            const r = await api.admin.refreshPhotos(false);
            setState(r.checked ? `${r.found}/${r.checked} photos trouvées` + (r.missing.length ? ` (sans photo : ${r.missing.join(', ')})` : '') : 'Toutes les plantes ont déjà une photo');
            reload();
          } catch (e) {
            setState(e.message);
          }
        }}
      >
        {state === 'busy' ? 'Recherche des photos…' : '🔄 Photos réelles (Wikipédia)'}
      </button>
      {state && state !== 'busy' && <span className="small muted">{state}</span>}
    </>
  );
}

// ----------------------------------------------------------------------------
const PERIODS = [
  ['month', 'Ce mois'],
  ['30', '30 jours'],
  ['90', '3 mois'],
  ['year', 'Cette année'],
  ['all', 'Tout'],
];

function SalesTab({ currency }) {
  const [period, setPeriod] = useState('month');
  const [d, setD] = useState(null);
  useEffect(() => {
    setD(null);
    api.admin.sales(period).then(setD);
  }, [period]);

  return (
    <section>
      <div className="chips">
        {PERIODS.map(([k, label]) => (
          <button key={k} className={period === k ? 'chip active' : 'chip'} onClick={() => setPeriod(k)}>{label}</button>
        ))}
      </div>
      {!d ? (
        <div className="loading">Calcul des ventes…</div>
      ) : (
        <>
          <div className="stats">
            <Stat label="Chiffre d’affaires" value={money(d.revenue, currency)} />
            <Stat label="Bénéfice réel" value={money(d.profit, currency)} accent />
            <Stat label="Marge" value={`${d.margin_pct} %`} />
            <Stat label="Commandes" value={d.orders} />
            <Stat label="Panier moyen" value={money(d.avg_basket, currency)} />
            <Stat label="En attente" value={`${d.pending_orders} · ${money(d.pending_revenue, currency)}`} />
          </div>
          <p className="muted small">Ventes = commandes confirmées, en préparation ou vendues / remises. Bénéfice = prix de vente − coût réel (plante, pot, terreau, frais, emballage cadeau).{d.gift_wraps ? ` ${d.gift_wraps} emballage(s) cadeau vendu(s).` : ''}</p>

          {d.monthly.length > 0 && (
            <div className="preview-card">
              <h3>Les 12 derniers mois</h3>
              <MonthlyChart rows={d.monthly} currency={currency} />
            </div>
          )}

          <div className="settings-grid">
            <div className="preview-card">
              <h3>🏆 Plantes qui se vendent le plus</h3>
              {d.top_plants.length ? (
                <RankList rows={d.top_plants.map((p) => ({ label: `${p.emoji || '🌿'} ${p.name}`, value: p.qty, note: `${p.qty} vendue${p.qty > 1 ? 's' : ''}` }))} />
              ) : <p className="muted">Pas encore de vente sur cette période.</p>}
            </div>
            <div className="preview-card">
              <h3>💰 Compositions les plus vendues</h3>
              {d.top_compos.length ? (
                <RankList rows={d.top_compos.map((c) => ({ label: c.name, value: c.qty, note: `${c.qty} · ${signed(c.profit, currency)}` }))} />
              ) : <p className="muted">Pas encore de vente sur cette période.</p>}
              {d.channels?.length > 0 && (
                <>
                  <h3>📣 D’où viennent tes ventes</h3>
                  <RankList rows={d.channels.map((c) => ({ label: CHANNELS[c.channel] || c.channel, value: c.revenue, note: `${c.count} · ${money(c.revenue, currency)}` }))} />
                </>
              )}
              {d.packs.length > 0 && <p className="small">🎁 Packs : {d.packs.map((p) => `${p.name} × ${p.qty}`).join(', ')}</p>}
            </div>
            <div className="preview-card">
              <h3>🐢 En stock mais pas vendues depuis 30 jours</h3>
              {d.slow.length ? (
                <>
                  <ul className="slow-list">
                    {d.slow.map((p) => <li key={p.plant_id}>{p.emoji} {p.name} <span className="muted small">— {p.stock_qty} en stock · {money(p.value, currency)} immobilisés</span></li>)}
                  </ul>
                  <p className="muted small">Idées : les mettre en avant, en faire un pack, changer de pot, ou baisser un peu le prix.</p>
                </>
              ) : <p className="muted">Tout ton stock tourne bien 👍</p>}
            </div>
          </div>
        </>
      )}
    </section>
  );
}

function RankList({ rows }) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <ul className="rank">
      {rows.map((r) => (
        <li key={r.label}>
          <span className="rank-label">{r.label}</span>
          <span className="rank-bar"><span style={{ width: `${(r.value / max) * 100}%` }} /></span>
          <span className="rank-note small">{r.note}</span>
        </li>
      ))}
    </ul>
  );
}

function MonthlyChart({ rows, currency }) {
  const max = Math.max(...rows.map((r) => r.revenue), 1);
  return (
    <div className="month-chart">
      {rows.map((r) => {
        const [y, m] = r.month.split('-');
        return (
          <div key={r.month} className="month-col" title={`${MONTHS[Number(m) - 1]} ${y} : ${money(r.revenue, currency)} de ventes, ${money(r.profit, currency)} de bénéfice, ${r.orders} commande(s)`}>
            <span className="month-val small">{Math.round(r.revenue)}</span>
            <div className="bar-wrap">
              <div className="bar rev" style={{ height: `${(r.revenue / max) * 100}%` }}>
                <div className="bar prof" style={{ height: `${r.revenue ? Math.max(0, (r.profit / r.revenue) * 100) : 0}%` }} />
              </div>
            </div>
            <span className="small muted">{MONTHS[Number(m) - 1]}</span>
          </div>
        );
      })}
      <div className="legend small"><span className="sw rev" /> Ventes <span className="sw prof" /> dont bénéfice</div>
    </div>
  );
}

// ----------------------------------------------------------------------------
function PacksTab({ data, reload }) {
  const [editing, setEditing] = useState(null);
  const cur = data.settings.currency;
  return (
    <section>
      <div className="row-btns end">
        <button className="btn" onClick={() => setEditing({ pot_id: (data.pots.find((x) => x.shape === 'bol') || data.pots[0])?.id, extra_cost: 3 })}>🌵 + Créer une coupe mixte</button>
        <button className="btn primary" onClick={() => setEditing({})}>+ Créer un pack</button>
      </div>
      <div className="pack-grid">
        {data.packs.map((pk) => (
          <div key={pk.id} className={`pack-card ${pk.active ? '' : 'inactive'}`}>
            {pk.image_url ? <img src={pk.image_url} alt="" className="compo-photo" style={{ height: 150 }} /> : <PackCollage pack={pk} data={data} height={150} />}
            <strong>{pk.is_coupe && '🌵 '}{pk.name} {!pk.active && <span className="badge muted">masqué</span>}</strong>
            <span className="muted small">{pk.items.map((i) => `${i.qty}× ${i.plant_name}`).join(' · ')}{pk.is_coupe && ` — dans ${pk.pot.name}`}</span>
            <div><span className="price">{money(pk.price, cur)}</span> <span className="muted small">coût {money(pk.cost, cur)}</span></div>
            <span className={pk.profit < 0 ? 'neg' : 'pos'}>Bénéfice {money(pk.profit, cur)}</span>
            {pk.stock_qty > 0 && <span className="badge ok">{pk.stock_qty} déjà prête{pk.stock_qty > 1 ? 's' : ''}</span>}
            {!pk.available && <span className="badge warn">{pk.stock_qty === 0 ? 'Épuisée' : 'Stock insuffisant'}</span>}
            <div className="row-btns tight">
              <button className="btn small-btn" onClick={() => setEditing(pk)}>✏️ Modifier</button>
              <Link className="btn small-btn" to={`/publications?pack=${pk.id}`}>📣</Link>
              <ShareButton className="btn small-btn" url={`${siteUrl(data.settings.public_url)}/pack/${pk.id}`} title={`${pk.name} — ${money(pk.price, cur)} | FIORA`} label="🔗" />
              <button
                className="btn small-btn"
                onClick={async () => {
                  if (confirm(`Supprimer le pack « ${pk.name} » ?`)) {
                    await api.admin.deletePack(pk.id);
                    reload();
                  }
                }}
              >
                🗑️
              </button>
            </div>
          </div>
        ))}
        {!data.packs.length && <p className="muted">Aucun pack. Crée par exemple un « Coffret cadeau » ou un « Pack bureau ».</p>}
      </div>
      {editing && <PackForm pack={editing} data={data} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
    </section>
  );
}

// ----------------------------------------------------------------------------
function ManualSaleForm({ data, onClose, onSaved }) {
  const plants = [...data.plants].sort((a, b) => b.in_shop - a.in_shop || a.name.localeCompare(b.name));
  const pots = data.pots;
  const today = new Date().toISOString().slice(0, 10);
  const priceOf = (plant_id, pot_id) => data.combos.find((c) => c.plant_id === Number(plant_id) && c.pot_id === Number(pot_id))?.price ?? '';
  const first = { plant_id: plants[0]?.id, pot_id: pots[0]?.id, qty: 1 };
  const [f, setF] = useState({ date: today, customer_name: '', phone: '', channel: 'direct', note: '', lines: [{ ...first, unit_price: priceOf(first.plant_id, first.pot_id) }] });
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const cur = data.settings.currency;
  const s = data.settings;
  const costOf = (l) => {
    const p = data.plants.find((x) => x.id === Number(l.plant_id));
    const po = data.pots.find((x) => x.id === Number(l.pot_id));
    return p && po ? previewCost(p.purchase_price, po.purchase_price, s) : 0;
  };
  const total = f.lines.reduce((t, l) => t + (Number(l.unit_price) || 0) * l.qty, 0);
  const cost = f.lines.reduce((t, l) => t + costOf(l) * l.qty, 0);
  const setLine = (i, patch) =>
    setF({
      ...f,
      lines: f.lines.map((l, j) => {
        if (j !== i) return l;
        const n = { ...l, ...patch };
        // nouveau couple plante + pot : on propose le prix de l'app
        if (('plant_id' in patch || 'pot_id' in patch) && !('unit_price' in patch)) n.unit_price = priceOf(n.plant_id, n.pot_id);
        return n;
      }),
    });

  if (result)
    return (
      <Modal title="Vente enregistrée ✓" onClose={onSaved}>
        <p>Vente n°{result.id} : <strong>{money(result.total, cur)}</strong>, bénéfice <strong className="pos">{money(result.profit, cur)}</strong>.</p>
        {result.warnings.length > 0 && <div className="notice warn-box">{result.warnings.map((w) => <div key={w}>⚠️ {w}</div>)}</div>}
        <button className="btn primary block" onClick={onSaved}>OK</button>
      </Modal>
    );

  return (
    <Modal title="Enregistrer une vente directe" onClose={onClose} wide>
      <form
        className="form"
        onSubmit={async (e) => {
          e.preventDefault();
          setError('');
          try {
            setResult(await api.admin.manualSale(f));
          } catch (err) {
            setError(err.message);
          }
        }}
      >
        <div className="form-grid">
          <label>Date de la vente<input type="date" max={today} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></label>
          <label>Client (optionnel)<input value={f.customer_name} placeholder="Vente directe" onChange={(e) => setF({ ...f, customer_name: e.target.value })} /></label>
          <label>Téléphone (optionnel)<input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></label>
          <label>Comment il t’a trouvé ?
            <select value={f.channel} onChange={(e) => setF({ ...f, channel: e.target.value })}>
              {Object.entries(CHANNELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
        </div>

        <h3>Ce que tu as vendu</h3>
        <p className="muted small">Le pot n’est pas dans la liste ? Ajoute-le d’abord dans l’onglet « Pots » (avec son prix d’achat), puis reviens ici.</p>
        {f.lines.map((l, i) => {
          const c = costOf(l);
          const profit = (Number(l.unit_price) || 0) - c;
          return (
            <div key={i} className="sale-row">
              <label>Plante
                <select value={l.plant_id} onChange={(e) => setLine(i, { plant_id: Number(e.target.value) })}>
                  {plants.map((p) => <option key={p.id} value={p.id}>{p.emoji} {p.name} (stock {p.stock_qty})</option>)}
                </select>
              </label>
              <label>Pot
                <select value={l.pot_id} onChange={(e) => setLine(i, { pot_id: Number(e.target.value) })}>
                  {pots.map((p) => <option key={p.id} value={p.id}>{p.name} — {money(p.purchase_price, cur)}</option>)}
                </select>
              </label>
              <label>Quantité<input type="number" min="1" value={l.qty} onChange={(e) => setLine(i, { qty: Math.max(1, Number(e.target.value) || 1) })} /></label>
              <label>Prix de vente unitaire<input type="number" required min="0" step="0.5" value={l.unit_price} onChange={(e) => setLine(i, { unit_price: e.target.value })} /></label>
              <span className={`small ${profit < 0 ? 'neg' : 'pos'}`}>coût {money(c, cur)}<br />bénéf. {money(profit, cur)}/u</span>
              {f.lines.length > 1 && <button type="button" className="icon-btn" onClick={() => setF({ ...f, lines: f.lines.filter((_, j) => j !== i) })}>🗑️</button>}
            </div>
          );
        })}
        <button type="button" className="btn ghost" onClick={() => setF({ ...f, lines: [...f.lines, { ...first, unit_price: priceOf(first.plant_id, first.pot_id) }] })}>+ Une autre plante</button>
        <label>Note (finition, détails…)<input value={f.note} placeholder="ex. pierres de mer sur le dessus" onChange={(e) => setF({ ...f, note: e.target.value })} /></label>
        <div className={`notice ${total - cost < 0 ? 'danger' : 'ok'}`}>
          Total encaissé : <strong>{money(total, cur)}</strong> · coût réel {money(cost, cur)} · bénéfice <strong>{money(total - cost, cur)}</strong>
        </div>
        <p className="muted small">La vente est enregistrée comme « vendue / remise » et payée : le stock des plantes (et des pots comptés) baisse automatiquement.</p>
        {error && <div className="notice danger">{error}</div>}
        <div className="row-btns end">
          <button type="button" className="btn ghost" onClick={onClose}>Annuler</button>
          <button className="btn primary">Enregistrer la vente</button>
        </div>
      </form>
    </Modal>
  );
}

// ----------------------------------------------------------------------------
const EXPENSE_CATS = {
  plantes: '🌿 Plantes',
  pots: '🏺 Pots',
  terreau: '🪨 Terreau / cailloux',
  marbre: '🤍 Pierres de marbre',
  decoration: '🐚 Décoration (pierres de mer…)',
  transport: '🚗 Transport',
  emballage: '🎁 Emballage / cartes',
  publicite: '📣 Publicité',
  autre: '✨ Autre',
};

function FinanceTab({ data, reload }) {
  const cur = data.settings.currency;
  const [period, setPeriod] = useState('month');
  const [fin, setFin] = useState(null);
  const [list, setList] = useState(null);
  const [adding, setAdding] = useState(false);
  const [capital, setCapital] = useState(data.settings.cash_start ?? 0);

  const load = () => {
    api.admin.finance(period).then(setFin);
    api.admin.expenses(period).then(setList);
  };
  useEffect(load, [period]);

  const saveCapital = async () => {
    await api.admin.saveSettings({ cash_start: Number(capital) || 0 });
    load();
    reload(); // sinon l'onglet Réglages remettrait l'ancien capital
  };

  return (
    <section>
      <div className="manual-cta">
        <div>
          <strong>Tu as acheté des plantes, des pots ou du matériel ?</strong>
          <p className="muted small">Note-le ici : le stock augmente tout seul et ta caisse reste juste.</p>
        </div>
        <button className="btn primary" onClick={() => setAdding(true)}>+ Nouvel achat / dépense</button>
      </div>

      <div className="chips">
        {PERIODS.map(([k, label]) => (
          <button key={k} className={period === k ? 'chip active' : 'chip'} onClick={() => setPeriod(k)}>{label}</button>
        ))}
      </div>

      {!fin ? (
        <div className="loading">Calcul…</div>
      ) : (
        <>
          <div className="stats">
            <Stat label="💵 Encaissé" value={money(fin.income, cur)} />
            <Stat label="💸 Dépensé" value={money(fin.expenses, cur)} />
            <Stat label="Résultat net" value={money(fin.net, cur)} accent />
            <Stat label="🏦 Argent en caisse (total)" value={money(fin.cash, cur)} />
            <Stat label="⏳ À encaisser" value={`${money(fin.pending, cur)} · ${fin.pending_orders} cde`} />
            <Stat label="📦 Valeur du stock" value={money(fin.stock_value, cur)} />
          </div>
          <p className="muted small">
            Encaissé = commandes remises au client ou payées. Résultat net = encaissé − toutes les dépenses de la période.
            Caisse = capital de départ + tout l’argent encaissé − toutes les dépenses depuis le début.
          </p>

          <div className="settings-grid">
            <div className="preview-card">
              <h3>📅 Encaissé et dépensé par mois</h3>
              {fin.months.length ? <CashChart rows={fin.months} currency={cur} /> : <p className="muted">Pas encore de mouvements.</p>}
            </div>
            <div className="preview-card">
              <h3>Où part l’argent ?</h3>
              {fin.by_category.length ? (
                <RankList rows={fin.by_category.map((c) => ({ label: EXPENSE_CATS[c.category] || c.category, value: c.total, note: money(c.total, cur) }))} />
              ) : <p className="muted">Aucune dépense sur cette période.</p>}
              <div className="capital">
                <label className="small">Capital de départ (l’argent que tu as mis au début)
                  <div className="share-link">
                    <input type="number" min="0" value={capital} onChange={(e) => setCapital(e.target.value)} />
                    <button className="btn" onClick={saveCapital}>OK</button>
                  </div>
                </label>
              </div>
            </div>
          </div>
        </>
      )}

      <h3>Historique des achats et dépenses</h3>
      {!list ? null : list.expenses.length === 0 ? (
        <p className="muted">Aucune dépense sur cette période.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Date</th><th>Catégorie</th><th>Détail</th><th>Fournisseur</th><th className="num">Qté</th><th className="num">Prix u.</th><th className="num">Montant</th><th></th></tr>
            </thead>
            <tbody>
              {list.expenses.map((e) => (
                <tr key={e.id}>
                  <td>{new Date(e.date).toLocaleDateString('fr-FR')}</td>
                  <td>{EXPENSE_CATS[e.category] || e.category}</td>
                  <td>
                    {e.plant_name && <>{e.plant_emoji} {e.plant_name}</>}
                    {e.pot_name && <>🏺 {e.pot_name}</>}
                    {e.description && <span className="muted"> {e.description}</span>}
                    {e.stock_added ? <span className="badge ok">+{e.qty} en stock</span> : null}
                  </td>
                  <td>{e.supplier || '—'}</td>
                  <td className="num">{e.qty != null ? `${e.qty}${e.unit ? ` ${e.unit}` : ''}` : '—'}</td>
                  <td className="num">{e.unit_price != null ? `${money(e.unit_price, '')}${e.unit ? ` /${e.unit}` : ''}` : '—'}</td>
                  <td className="num"><strong>{money(e.amount, cur)}</strong></td>
                  <td className="actions">
                    <button
                      className="icon-btn"
                      title="Supprimer (le stock ajouté est retiré)"
                      onClick={async () => {
                        if (!confirm('Supprimer cette dépense ?' + (e.stock_added ? ` Le stock ajouté (+${e.qty}) sera retiré.` : ''))) return;
                        await api.admin.deleteExpense(e.id);
                        load();
                        reload();
                      }}
                    >🗑️</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {adding && (
        <ExpenseForm
          data={data}
          suppliers={list?.suppliers || []}
          onClose={() => setAdding(false)}
          onSaved={() => { setAdding(false); load(); reload(); }}
        />
      )}
    </section>
  );
}

function CashChart({ rows, currency }) {
  const max = Math.max(...rows.flatMap((r) => [r.income, r.expenses]), 1);
  return (
    <div className="month-chart">
      {rows.map((r) => {
        const [y, m] = r.month.split('-');
        return (
          <div key={r.month} className="month-col" title={`${MONTHS[Number(m) - 1]} ${y} : encaissé ${money(r.income, currency)}, dépensé ${money(r.expenses, currency)}`}>
            <span className={`month-val small ${r.income - r.expenses < 0 ? 'neg' : 'pos'}`}>{Math.round(r.income - r.expenses)}</span>
            <div className="bar-wrap pair">
              <div className="bar in" style={{ height: `${(r.income / max) * 100}%` }} />
              <div className="bar out" style={{ height: `${(r.expenses / max) * 100}%` }} />
            </div>
            <span className="small muted">{MONTHS[Number(m) - 1]}</span>
          </div>
        );
      })}
      <div className="legend small"><span className="sw in" /> Encaissé <span className="sw out" /> Dépensé · chiffre = différence</div>
    </div>
  );
}

// Catégories où l'on peut noter une quantité (kg, sacs…) en plus du montant
const MATERIAL_CATS = ['marbre', 'terreau', 'decoration'];
const MATERIAL_UNITS = { kg: 'kg', sac: 'sac(s)', 'pièce': 'pièce(s)', L: 'litre(s)' };

function ExpenseForm({ data, suppliers, onClose, onSaved }) {
  const today = new Date().toISOString().slice(0, 10);
  const cur = data.settings.currency;
  const plants = [...data.plants].sort((a, b) => b.in_shop - a.in_shop || a.name.localeCompare(b.name));
  const [f, setF] = useState({ date: today, category: 'plantes', plant_id: plants[0]?.id, pot_id: data.pots[0]?.id, qty: 1, unit: 'kg', unit_price: '', amount: '', supplier: '', description: '', update_price: true });
  const [history, setHistory] = useState([]);
  const [error, setError] = useState('');
  const isPlant = f.category === 'plantes';
  const isPot = f.category === 'pots';
  const isMaterial = MATERIAL_CATS.includes(f.category);
  const item = isPlant ? data.plants.find((p) => p.id === Number(f.plant_id)) : isPot ? data.pots.find((p) => p.id === Number(f.pot_id)) : null;
  const total = isPlant || isPot ? (Number(f.qty) || 0) * (Number(f.unit_price) || 0) : Number(f.amount) || 0;

  useEffect(() => {
    if (!item) return setHistory([]);
    api.admin.priceHistory(isPlant ? 'plant' : 'pot', item.id).then(setHistory).catch(() => setHistory([]));
    if (f.unit_price === '') setF((x) => ({ ...x, unit_price: item.purchase_price || '' }));
  }, [f.category, f.plant_id, f.pot_id]);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.admin.addExpense({
        date: f.date,
        category: f.category,
        supplier: f.supplier,
        description: f.description,
        ...(isPlant ? { plant_id: f.plant_id, qty: f.qty, unit_price: f.unit_price, update_price: f.update_price } : {}),
        ...(isPot ? { pot_id: f.pot_id, qty: f.qty, unit_price: f.unit_price, update_price: f.update_price } : {}),
        ...(!isPlant && !isPot ? { amount: f.amount } : {}),
        ...(isMaterial && Number(f.qty) > 0 ? { qty: f.qty, unit: f.unit } : {}),
      });
      onSaved();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <Modal title="Nouvel achat / dépense" onClose={onClose} wide>
      <form className="form" onSubmit={submit}>
        <div className="form-grid">
          <label>Date<input type="date" max={today} value={f.date} onChange={set('date')} /></label>
          <label>Catégorie
            <select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value, unit_price: '' })}>
              {Object.entries(EXPENSE_CATS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label>Fournisseur / magasin
            <input list="suppliers" value={f.supplier} onChange={set('supplier')} placeholder="ex. Pépinière de la Soukra" />
            <datalist id="suppliers">{suppliers.map((s) => <option key={s} value={s} />)}</datalist>
          </label>
        </div>

        {(isPlant || isPot) && (
          <>
            <div className="form-grid">
              {isPlant ? (
                <label>Plante
                  <select value={f.plant_id} onChange={(e) => setF({ ...f, plant_id: Number(e.target.value), unit_price: '' })}>
                    {plants.map((p) => <option key={p.id} value={p.id}>{p.emoji} {p.name} (stock {p.stock_qty})</option>)}
                  </select>
                </label>
              ) : (
                <label>Pot
                  <select value={f.pot_id} onChange={(e) => setF({ ...f, pot_id: Number(e.target.value), unit_price: '' })}>
                    {data.pots.map((p) => <option key={p.id} value={p.id}>{p.name} (stock {p.stock_qty ?? 'non compté'})</option>)}
                  </select>
                </label>
              )}
              <label>Quantité<input type="number" min="1" required value={f.qty} onChange={set('qty')} /></label>
              <label>Prix unitaire ({cur})<input type="number" min="0" step="0.1" required value={f.unit_price} onChange={set('unit_price')} /></label>
            </div>
            <label className="toggle"><input type="checkbox" checked={f.update_price} onChange={set('update_price')} /> Utiliser ce prix comme nouveau prix d’achat (les coûts et marges se recalculent)</label>
            {item && Number(f.unit_price) > 0 && Number(f.unit_price) !== item.purchase_price && (
              <p className="small muted">Prix d’achat actuel : {money(item.purchase_price, cur)} → {Number(f.unit_price) > item.purchase_price ? '⬆️ plus cher' : '⬇️ moins cher'} de {money(Math.abs(Number(f.unit_price) - item.purchase_price), cur)}</p>
            )}
            {history.length > 0 && (
              <div className="history">
                <strong className="small">📜 Tes derniers achats de « {item?.name} »</strong>
                <ul className="small">
                  {history.slice(0, 5).map((h, i) => (
                    <li key={i}>{new Date(h.date).toLocaleDateString('fr-FR')} — {h.qty} × {money(h.unit_price, cur)}{h.supplier ? ` chez ${h.supplier}` : ''}</li>
                  ))}
                </ul>
              </div>
            )}
            <p className="muted small">Le stock de {isPlant ? 'la plante' : 'ce pot'} augmentera de {f.qty || 0}.</p>
          </>
        )}

        {!isPlant && !isPot && (
          <div className="form-grid">
            {isMaterial && (
              <>
                <label>Quantité<input type="number" min="0" step="0.1" value={f.qty} onChange={set('qty')} /></label>
                <label>Unité
                  <select value={f.unit} onChange={set('unit')}>
                    {Object.entries(MATERIAL_UNITS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </label>
              </>
            )}
            <label>Montant total ({cur})<input type="number" min="0" step="0.1" required value={f.amount} onChange={set('amount')} /></label>
          </div>
        )}
        {isMaterial && Number(f.qty) > 0 && Number(f.amount) > 0 && (
          <p className="muted small">Soit {money(Number(f.amount) / Number(f.qty), cur)} par {f.unit === 'L' ? 'litre' : f.unit}.</p>
        )}
        <label>Détail (optionnel)<input value={f.description} onChange={set('description')} placeholder={f.category === 'marbre' ? 'ex. Marbre blanc concassé' : f.category === 'decoration' ? 'ex. Pierres de mer 5 kg' : f.category === 'transport' ? 'ex. Taxi pépinière aller-retour' : ''} /></label>

        <div className="notice ok">Total de la dépense : <strong>{money(total, cur)}</strong></div>
        {error && <div className="notice danger">{error}</div>}
        <div className="row-btns end">
          <button type="button" className="btn ghost" onClick={onClose}>Annuler</button>
          <button className="btn primary">Enregistrer</button>
        </div>
      </form>
    </Modal>
  );
}

function MailTest() {
  const [to, setTo] = useState('');
  const [msg, setMsg] = useState('');
  return (
    <div>
      <h3>📧 Emails aux clients</h3>
      <p className="muted small">Quand une commande passe en « Prête », le client reçoit automatiquement un email (s’il a donné son adresse). Configuration Gmail : voir README.</p>
      <div className="share-link">
        <input type="email" placeholder="ton.email@gmail.com" value={to} onChange={(e) => setTo(e.target.value)} />
        <button
          type="button"
          className="btn"
          onClick={async () => {
            setMsg('Envoi…');
            try {
              const r = await api.admin.testMail(to);
              setMsg(`✓ Email de test envoyé à ${r.to}`);
            } catch (e) {
              setMsg(e.message);
            }
          }}
        >
          Tester
        </button>
      </div>
      {msg && <p className="small">{msg}</p>}
    </div>
  );
}
