'use client';
// =====================================================================
// Boutique (style épuré) : catégories en haut, grandes photos, nom + prix.
// Filtres et tri dans un panneau « Filtrer ». L'admin peut changer le prix (✎).
// =====================================================================
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from '../router.jsx';
import { api } from '../api.js';
import { t, pname } from '../i18n.js';
import { CATEGORIES, norm } from '../utils.js';
import { plantPhoto } from '../components/PotPreview.jsx';
import { useCart, openCart } from '../components/Cart.jsx';
import PriceEdit, { withPrice } from '../components/PriceEdit.jsx';
import { FavButton, HeartIcon, useFavorites } from '../components/Favorites.jsx';

const SORTS = [
  ['reco', 'Recommandés'],
  ['price-asc', 'Prix croissant'],
  ['price-desc', 'Prix décroissant'],
  ['name', 'Nom (A → Z)'],
];

export const BagIcon = ({ size = 20 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 8h14l-1.2 12.1a1 1 0 0 1-1 .9H7.2a1 1 0 0 1-1-.9L5 8Z" /><path d="M9 10V7a3 3 0 0 1 6 0v3" />
  </svg>
);

// Une plante = sa composition conseillée (le pot le mieux noté encore en stock)
export function productsFrom(data) {
  if (!data) return [];
  const pots = new Map(data.pots.map((p) => [p.id, p]));
  return data.plants
    .map((plant) => {
      const combos = data.combos.filter((c) => c.plant_id === plant.id);
      if (!combos.length) return null;
      const byPot = new Map(combos.map((c) => [c.pot_id, c]));
      const ranked = (data.advice?.[plant.id] || []).map((a) => byPot.get(a.pot_id)).filter(Boolean);
      const pick = ranked.find((c) => pots.get(c.pot_id)?.stock_qty !== 0) || ranked[0] || combos[0];
      return { plant, pot: pots.get(pick.pot_id), combo: pick, price: pick.price, photo: pick.image_url || plantPhoto(plant), stock: plant.stock_qty };
    })
    .filter(Boolean);
}

export default function Shop() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState('');
  const [sort, setSort] = useState('reco');
  const [opts, setOpts] = useState([]);
  const [priceMax, setPriceMax] = useState(null);
  const [open, setOpen] = useState(false);
  const [added, setAdded] = useState(null);
  const [cols, setCols] = useState(() => {
    try { return Number(localStorage.getItem('fiora-shop-cols')) || 4; } catch { return 4; }
  });
  const cart = useCart();
  const fav = useFavorites();
  const favOnly = params.get('fav') === '1';
  const cat = !favOnly && CATEGORIES[params.get('cat')] ? params.get('cat') : '';

  useEffect(() => { api.catalog().then(setData).catch((e) => setError(e.message)); }, []);

  const products = useMemo(() => productsFrom(data), [data]);
  const maxPrice = useMemo(() => Math.ceil(Math.max(0, ...products.map((p) => p.price))), [products]);
  const limit = priceMax ?? maxPrice;

  const OPTIONS = [
    { k: 'stock', label: t('En stock'), test: (p) => p.stock > 0 },
    { k: 'easy', quick: true, label: t('Faciles'), test: (p) => p.plant.difficulty === 1 },
    { k: 'pet', quick: true, label: t('Sans danger pour animaux'), test: (p) => p.plant.toxicity_level === 'aucune' },
  ];

  const list = useMemo(() => {
    const nq = norm(q);
    const l = products.filter((p) => {
      if (favOnly && !fav.has(p.plant.id)) return false;
      if (cat && p.plant.category !== cat) return false;
      if (nq && ![p.plant.name, p.plant.latin_name, p.plant.arabic_name].some((f) => norm(f).includes(nq))) return false;
      if (p.price > limit) return false;
      return OPTIONS.filter((o) => opts.includes(o.k)).every((o) => o.test(p));
    });
    const avail = (p) => (p.stock > 0 ? 0 : 1);
    const sorters = {
      reco: (a, b) => avail(a) - avail(b) || !!b.combo.image_url - !!a.combo.image_url || !!b.combo.featured - !!a.combo.featured || a.price - b.price,
      'price-asc': (a, b) => avail(a) - avail(b) || a.price - b.price,
      'price-desc': (a, b) => avail(a) - avail(b) || b.price - a.price,
      name: (a, b) => pname(a.plant).localeCompare(pname(b.plant)),
    };
    return l.sort(sorters[sort]);
  }, [products, q, sort, limit, opts, cat, favOnly, fav.ids]);

  if (error) return <div className="notice danger">{error}</div>;
  if (!data) return <div className="loading">{t('Chargement…')}</div>;

  const cur = data.currency;
  const setCat = (k) => { const p = new URLSearchParams(params); p.delete('fav'); if (k) p.set('cat', k); else p.delete('cat'); setParams(p, { replace: true }); };
  const showFav = () => { const p = new URLSearchParams(params); p.delete('cat'); p.set('fav', '1'); setParams(p, { replace: true }); };
  const exitFav = () => { const p = new URLSearchParams(params); p.delete('fav'); setParams(p, { replace: true }); };
  const toggleOpt = (k) => setOpts((o) => (o.includes(k) ? o.filter((x) => x !== k) : [...o, k]));
  const nActive = opts.filter((k) => !OPTIONS.find((o) => o.k === k)?.quick).length + (q ? 1 : 0) + (priceMax != null && priceMax < maxPrice ? 1 : 0) + (sort !== 'reco' ? 1 : 0);
  const reset = () => { setOpts([]); setPriceMax(null); setQ(''); setSort('reco'); };
  const changeCols = (d) => {
    const n = Math.min(5, Math.max(2, cols + d));
    setCols(n);
    try { localStorage.setItem('fiora-shop-cols', n); } catch {}
  };
  const addToCart = (e, p) => {
    e.preventDefault();
    cart.add({ plant_id: p.plant.id, pot_id: p.pot.id });
    setAdded(p.plant.id);
    setTimeout(() => setAdded((x) => (x === p.plant.id ? null : x)), 1600);
  };

  return (
    <div className="bk-shop">
      <div className="bk-bar">
        <button className="bk-bar-btn" onClick={() => setOpen(true)}>{t('Filtrer')}{nActive > 0 && ` (${nActive})`}</button>
        <nav className="bk-tabs">
          {OPTIONS.filter((o) => o.quick).map((o) => (
            <button key={o.k} className={opts.includes(o.k) ? 'on' : ''} onClick={() => toggleOpt(o.k)}>{o.label}</button>
          ))}
          <button className={favOnly ? 'on bk-tab-fav' : 'bk-tab-fav'} onClick={() => (favOnly ? exitFav() : showFav())}><HeartIcon on={favOnly} size={15} /> {t('Favoris')}{fav.ids.length > 0 && ` (${fav.ids.length})`}</button>
        </nav>
        <div className="bk-view">
          <span>{t('Vue')}</span>
          <button onClick={() => changeCols(1)} disabled={cols >= 5} aria-label={t('Plus petit')}>−</button>
          <button onClick={() => changeCols(-1)} disabled={cols <= 2} aria-label={t('Plus grand')}>+</button>
        </div>
      </div>

      <div className={`bk-grid cols-${cols}`}>
        {list.map((p) => {
          const out = p.stock <= 0;
          const tag = out ? t('Épuisé') : p.stock === 1 ? t('Dernière pièce') : p.combo.featured ? t('Coup de cœur') : null;
          return (
            <Link key={p.plant.id} to={`/c/${p.plant.id}/${p.pot.id}`} className={out ? 'bk-card out' : 'bk-card'}>
              <span className="bk-img">
                <ProductImage src={p.photo} alt={pname(p.plant)} emoji={p.plant.emoji} />
                {tag && <span className="bk-tag">{tag}</span>}
                <FavButton plantId={p.plant.id} />
                {!out && (
                  <button className={added === p.plant.id ? 'bk-bag done' : 'bk-bag'} onClick={(e) => addToCart(e, p)} aria-label={t('Ajouter au panier')} title={t('Ajouter au panier')}>
                    {added === p.plant.id ? '✓' : <BagIcon />}
                  </button>
                )}
              </span>
              <span className="bk-info">
                <span className="bk-name">{pname(p.plant)}</span>
                <PriceEdit combo={p.combo} cur={cur} className="bk-price" onSaved={(price) => setData((d) => withPrice(d, p.plant.id, p.pot.id, price))} />
              </span>
            </Link>
          );
        })}
        {list.length === 0 && (
          <div className="bk-empty">
            <p>{favOnly ? t('Pas encore de favoris : touchez le ♡ sur une plante pour la garder ici.') : t('Aucun produit ne correspond à ces filtres.')}</p>
            <button className="bk-link" onClick={() => { reset(); setCat(''); }}>{t('Tout voir')}</button>
          </div>
        )}
      </div>

      {added && <button className="bk-toast" onClick={openCart}>✓ {t('Ajouté au panier')} — {t('Voir le panier')}</button>}

      {open && <div className="bk-backdrop" onClick={() => setOpen(false)} />}
      <aside className={open ? 'bk-drawer open' : 'bk-drawer'} aria-hidden={!open}>
        <div className="bk-drawer-top">
          <h3>{t('Filtres')}</h3>
          <button onClick={() => setOpen(false)} aria-label={t('Fermer')}>✕</button>
        </div>
        <input className="bk-search" type="search" placeholder={t('Rechercher une plante…')} value={q} onChange={(e) => setQ(e.target.value)} />
        <h4>{t('Trier par')}</h4>
        <div className="bk-chips">
          {SORTS.map(([k, l]) => (
            <button key={k} className={sort === k ? 'bk-chip on' : 'bk-chip'} onClick={() => setSort(k)}>{t(l)}</button>
          ))}
        </div>
        <h4>{t('Prix maximum')} <span className="bk-price-val">{limit} {cur}</span></h4>
        <input className="bk-range" type="range" min={0} max={maxPrice} step={1} value={limit} onChange={(e) => setPriceMax(Number(e.target.value))} />
        <h4>{t('Options')}</h4>
        <div className="bk-chips">
          {OPTIONS.map((o) => (
            <button key={o.k} className={opts.includes(o.k) ? 'bk-chip on' : 'bk-chip'} onClick={() => toggleOpt(o.k)}>
              {opts.includes(o.k) ? '✓ ' : ''}{o.label}
            </button>
          ))}
        </div>
        <div className="bk-drawer-foot">
          <button className="btn" onClick={reset}>↺ {t('Effacer')}</button>
          <button className="btn primary" onClick={() => setOpen(false)}>{t('Voir')} {list.length} {t('plantes')}</button>
        </div>
      </aside>
    </div>
  );
}

// Photo du produit ; si elle ne charge pas, on affiche l'icône de la plante
export function ProductImage({ src, alt, emoji }) {
  const [broken, setBroken] = useState(false);
  if (!src || broken) return <span className="bk-emoji">{emoji || '🌿'}</span>;
  return <img src={src} alt={alt} loading="lazy" onError={() => setBroken(true)} />;
}
