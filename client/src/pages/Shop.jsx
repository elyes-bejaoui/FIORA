// =====================================================================
// Boutique : toutes les plantes en vente, avec le pot conseillé par FIORA.
// Filtres à gauche (cases à cocher), tri, densité de la grille.
// =====================================================================
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { t, pname, isAr } from '../i18n.js';
import { CATEGORIES, money, norm, inSeason } from '../utils.js';
import { plantPhoto } from '../components/PotPreview.jsx';
import { useCart, openCart } from '../components/Cart.jsx';

const SORTS = [
  ['reco', 'Recommandés'],
  ['price-asc', 'Prix croissant'],
  ['price-desc', 'Prix décroissant'],
  ['name', 'Nom (A → Z)'],
];

export default function Shop() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState('');
  const [sort, setSort] = useState('reco');
  const [cols, setCols] = useState(() => {
    try { return Number(localStorage.getItem('fiora-shop-cols')) || 4; } catch { return 4; }
  });
  const [open, setOpen] = useState(false); // filtres sur mobile
  const [priceMax, setPriceMax] = useState(null);
  const [added, setAdded] = useState(null);
  const cart = useCart();

  // Les catégories cochées suivent l'adresse (?cat=interieur,fleurie) : la barre du haut y mène
  const cats = (params.get('cat') || '').split(',').filter((c) => CATEGORIES[c]);
  const [opts, setOpts] = useState([]);

  useEffect(() => {
    api.catalog().then(setData).catch((e) => setError(e.message));
  }, []);

  // Un produit = une plante + le pot conseillé (le mieux noté, encore en stock)
  const products = useMemo(() => {
    if (!data) return [];
    const pots = new Map(data.pots.map((p) => [p.id, p]));
    return data.plants
      .map((plant) => {
        const combos = data.combos.filter((c) => c.plant_id === plant.id);
        if (!combos.length) return null;
        const byPot = new Map(combos.map((c) => [c.pot_id, c]));
        const ranked = (data.advice?.[plant.id] || []).map((a) => byPot.get(a.pot_id)).filter(Boolean);
        const pick = ranked.find((c) => pots.get(c.pot_id)?.stock_qty !== 0) || ranked[0] || combos[0];
        const pot = pots.get(pick.pot_id);
        const prices = combos.filter((c) => pots.get(c.pot_id)?.stock_qty !== 0).map((c) => c.price);
        return {
          plant, pot, combo: pick,
          price: pick.price,
          minPrice: prices.length ? Math.min(...prices) : pick.price,
          photo: pick.image_url || plantPhoto(plant),
          stock: plant.stock_qty,
          reviews: data.reviews?.[plant.id],
        };
      })
      .filter(Boolean);
  }, [data]);

  const maxPrice = useMemo(() => Math.ceil(Math.max(0, ...products.map((p) => p.price))), [products]);
  const limit = priceMax ?? maxPrice;

  const OPTIONS = [
    { k: 'stock', icon: '✅', label: t('En stock'), test: (p) => p.stock > 0 },
    { k: 'season', icon: '🌸', label: t('De saison'), test: (p) => inSeason(p.plant) },
    { k: 'easy', icon: '👍', label: t('Faciles'), test: (p) => p.plant.difficulty === 1 },
    { k: 'pet', icon: '🐾', label: t('Sans danger pour animaux'), test: (p) => p.plant.toxicity_level === 'aucune' },
    { k: 'photo', icon: '📸', label: t('Vraie photo FIORA'), test: (p) => !!p.combo.image_url || p.plant.image_url?.startsWith('/uploads/') },
  ];

  const matches = (p, { skipCat = false } = {}) => {
    const nq = norm(q);
    if (nq && ![p.plant.name, p.plant.latin_name, p.plant.arabic_name].some((f) => norm(f).includes(nq))) return false;
    if (!skipCat && cats.length && !cats.includes(p.plant.category)) return false;
    if (p.price > limit) return false;
    return OPTIONS.filter((o) => opts.includes(o.k)).every((o) => o.test(p));
  };

  const list = useMemo(() => {
    const l = products.filter((p) => matches(p));
    const avail = (p) => (p.stock > 0 ? 0 : 1);
    const sorters = {
      reco: (a, b) => avail(a) - avail(b) || !!b.combo.image_url - !!a.combo.image_url || !!b.combo.featured - !!a.combo.featured || a.price - b.price,
      'price-asc': (a, b) => avail(a) - avail(b) || a.price - b.price,
      'price-desc': (a, b) => avail(a) - avail(b) || b.price - a.price,
      name: (a, b) => pname(a.plant).localeCompare(pname(b.plant)),
    };
    return l.sort(sorters[sort]);
  }, [products, q, sort, limit, opts, params]);

  if (error) return <div className="notice danger">{error}</div>;
  if (!data) return <div className="loading">{t('Chargement…')}</div>;

  const cur = data.currency;
  const setCats = (next) => {
    const p = new URLSearchParams(params);
    if (next.length) p.set('cat', next.join(',')); else p.delete('cat');
    setParams(p, { replace: true });
  };
  const toggleCat = (k) => setCats(cats.includes(k) ? cats.filter((c) => c !== k) : [...cats, k]);
  const toggleOpt = (k) => setOpts((o) => (o.includes(k) ? o.filter((x) => x !== k) : [...o, k]));
  const nActive = cats.length + opts.length + (priceMax != null && priceMax < maxPrice ? 1 : 0);
  const reset = () => { setCats([]); setOpts([]); setPriceMax(null); setQ(''); };
  const setColsSaved = (n) => { setCols(n); try { localStorage.setItem('fiora-shop-cols', n); } catch {} };

  const addToCart = (p) => {
    cart.add({ plant_id: p.plant.id, pot_id: p.pot.id });
    setAdded(p.plant.id);
    setTimeout(() => setAdded((x) => (x === p.plant.id ? null : x)), 1600);
  };


  return (
    <div className="shop">
      <ShopBanner cat={cats.length === 1 ? cats[0] : null} count={list.length} />

      <nav className="crumbs" aria-label={t('Fil d’Ariane')}>
        <Link to="/">{t('Accueil')}</Link>
        <span>{isAr() ? '‹' : '›'}</span>
        <Link to="/boutique">{t('Boutique')}</Link>
        {cats.length === 1 && <><span>{isAr() ? '‹' : '›'}</span><strong>{CATEGORIES[cats[0]].label}</strong></>}
      </nav>

      <div className="dict-layout">
        {open && <div className="filters-backdrop" onClick={() => setOpen(false)} />}
        <aside className={open ? 'dict-filters open' : 'dict-filters'}>
          <div className="filters-top">
            <strong>☰ {t('Filtres')}</strong>
            {nActive > 0 && <button className="link-btn" onClick={reset}>↺ {t('Réinitialiser')}</button>}
            <button className="filters-close" onClick={() => setOpen(false)} aria-label={t('Fermer')}>✕</button>
          </div>

          <div className="filter-group">
            <h4>{t('Type de plante')}</h4>
            {Object.entries(CATEGORIES).map(([k, v]) => {
              const n = products.filter((p) => p.plant.category === k && matches(p, { skipCat: true })).length;
              const on = cats.includes(k);
              return (
                <label key={k} className={`filter-item${on ? ' on' : ''}${!n && !on ? ' empty' : ''}`}>
                  <input type="checkbox" checked={on} onChange={() => toggleCat(k)} />
                  <span className="fi-icon">{v.icon}</span>
                  <span className="fi-label">{v.label}</span>
                  <span className="fi-count">{n}</span>
                </label>
              );
            })}
          </div>

          <div className="filter-group">
            <h4>{t('Prix')}</h4>
            <div className="price-filter">
              <div className="price-values"><span>{money(0, cur)}</span><strong>{t('jusqu’à')} {money(limit, cur)}</strong></div>
              <input type="range" min={0} max={maxPrice} step={1} value={limit} onChange={(e) => setPriceMax(Number(e.target.value))} aria-label={t('Prix maximum')} />
            </div>
          </div>

          <div className="filter-group">
            <h4>{t('Options')}</h4>
            {OPTIONS.map((o) => {
              const on = opts.includes(o.k);
              const n = list.filter(o.test).length;
              return (
                <label key={o.k} className={`filter-item${on ? ' on' : ''}${!n && !on ? ' empty' : ''}`}>
                  <input type="checkbox" checked={on} onChange={() => toggleOpt(o.k)} />
                  <span className="fi-icon">{o.icon}</span>
                  <span className="fi-label">{o.label}</span>
                  <span className="fi-count">{n}</span>
                </label>
              );
            })}
          </div>
          <button className="btn primary filters-apply" onClick={() => setOpen(false)}>
            {t('Voir')} {list.length} {t('produits')}
          </button>
        </aside>

        <div className="dict-main">
          <div className="shop-toolbar">
            <button className="btn filters-open" onClick={() => setOpen(true)}>☰ {t('Filtres')}{nActive > 0 && ` (${nActive})`}</button>
            <span className="shop-count"><strong>{list.length}</strong> {t('produit(s)')}</span>
            <input className="shop-search" type="search" placeholder={t('Filtrer par nom…')} value={q} onChange={(e) => setQ(e.target.value)} />
            <label className="shop-sort">
              <span>⇅ {t('Trier par')}</span>
              <select value={sort} onChange={(e) => setSort(e.target.value)}>
                {SORTS.map(([k, l]) => <option key={k} value={k}>{t(l)}</option>)}
              </select>
            </label>
            <div className="shop-cols" role="group" aria-label={t('Affichage')}>
              {[3, 4, 5].map((n) => (
                <button key={n} className={cols === n ? 'active' : ''} onClick={() => setColsSaved(n)} title={`${n} ${t('par ligne')}`}>
                  {Array.from({ length: n }).map((_, i) => <i key={i} />)}
                </button>
              ))}
            </div>
          </div>

          <div className={`shop-grid cols-${cols}`}>
            {list.map((p) => {
              const out = p.stock <= 0;
              const last = p.stock === 1;
              const real = !!p.combo.image_url || p.plant.image_url?.startsWith('/uploads/');
              const link = `/c/${p.plant.id}/${p.pot.id}`;
              return (
                <article key={p.plant.id} className={out ? 'product out' : 'product'}>
                  <Link to={link} className="product-img">
                    <ProductImage src={p.photo} alt={pname(p.plant)} emoji={p.plant.emoji} />
                    <span className="product-badges">
                      {out && <span className="pbadge out">{t('Épuisé')}</span>}
                      {last && <span className="pbadge last">{t('Dernière pièce')}</span>}
                      {!out && inSeason(p.plant) && <span className="pbadge season">🌸 {t('De saison')}</span>}
                      {p.combo.featured && <span className="pbadge fav">💚 {t('Coup de cœur')}</span>}
                    </span>
                    {real && <span className="pbadge real">📸 {t('Vraie photo')}</span>}
                  </Link>
                  <div className="product-body">
                    <span className="product-cat">{CATEGORIES[p.plant.category]?.label}</span>
                    <Link to={link} className="product-name">{pname(p.plant)}</Link>
                    <span className="product-pot">🏺 {t('Pot conseillé')} : {p.pot.name}</span>
                    <div className="product-price">
                      <strong>{money(p.price, cur)}</strong>
                      {p.minPrice < p.price && <span className="product-from">{t('dès {prix} avec un autre pot', { prix: money(p.minPrice, cur) })}</span>}
                    </div>
                    <button className={added === p.plant.id ? 'btn primary product-add done' : 'btn primary product-add'} disabled={out} onClick={() => addToCart(p)}>
                      {out ? t('Épuisé') : added === p.plant.id ? `✓ ${t('Ajouté au panier')}` : <>
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 8h14l-1.2 12.1a1 1 0 0 1-1 .9H7.2a1 1 0 0 1-1-.9L5 8Z" /><path d="M9 10V7a3 3 0 0 1 6 0v3" /></svg>
                        {t('Ajouter au panier')}
                      </>}
                    </button>
                    <div className="product-links">
                      <Link to={`/composer?plant=${p.plant.id}`}>✏️ {t('Choisir un autre pot')}</Link>
                      {added === p.plant.id && <button className="link-btn" onClick={openCart}>{t('Voir le panier')} →</button>}
                    </div>
                    <p className="product-note">🛡️ {t('Prix en dinars tunisiens (DT) · rempotage inclus')}</p>
                  </div>
                </article>
              );
            })}
            {list.length === 0 && (
              <div className="shop-empty">
                <p>{t('Aucun produit ne correspond à ces filtres.')}</p>
                <button className="btn" onClick={reset}>↺ {t('Réinitialiser')}</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Photo du produit ; si elle ne charge pas, on affiche l'icône de la plante
function ProductImage({ src, alt, emoji }) {
  const [broken, setBroken] = useState(false);
  if (!src || broken) return <span className="product-emoji">{emoji || '🌿'}</span>;
  return <img src={src} alt={alt} loading="lazy" onError={() => setBroken(true)} />;
}

// ---------- Bannière en haut de la boutique (une photo par catégorie) ----------
// Les images sont dans client/public/images/banners/ : remplace-les par d'autres photos si tu veux.
const BANNERS = {
  all: { img: 'boutique', text: 'Plantes en pot, prêtes à offrir ou à décorer — préparées à la main à Carthage.' },
  interieur: { img: 'interieur', text: 'Des plantes faciles pour le salon, le bureau ou la chambre.' },
  exterieur: { img: 'exterieur', text: 'Des plantes qui aiment le soleil et le climat tunisien.' },
  succulente: { img: 'succulente', text: 'Cactus et plantes grasses : beaucoup de style, très peu d’eau.' },
  fleurie: { img: 'fleurie', text: 'Des fleurs et des couleurs pour chaque saison.' },
  aromatique: { img: 'boutique', text: 'Basilic, menthe, romarin… à garder près de la cuisine.' },
};

function ShopBanner({ cat, count }) {
  const b = BANNERS[cat] || BANNERS.all;
  const c = cat && CATEGORIES[cat];
  return (
    <section className="shop-banner">
      <img key={b.img} src={`/images/banners/${b.img}.jpg`} alt="" />
      <div className="shop-banner-text">
        <h1>{c ? <>{c.icon} {c.label}</> : <>🛍️ {t('Boutique')}</>}</h1>
        <p>{t(b.text)}</p>
        <span className="shop-banner-count">{count} {t('produit(s)')}</span>
      </div>
    </section>
  );
}
