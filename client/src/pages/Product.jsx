// =====================================================================
// Page produit : /c/:plantId/:potId (une plante dans un pot)
// Galerie à gauche, fiche d'achat à droite, entretien + avis + suggestions dessous.
// =====================================================================
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { t, pname, isAr } from '../i18n.js';
import PotPreview, { Compo3DImage, plantPhoto } from '../components/PotPreview.jsx';
import { useCart, openCart } from '../components/Cart.jsx';
import ShareButton from '../components/Share.jsx';
import Reviews from '../components/Reviews.jsx';
import Stars from '../components/Stars.jsx';
import { money, CATEGORIES, DIFFICULTY, POT_CATEGORIES, WATER_NEED, TOXICITY, SIZES, inSeason, siteUrl } from '../utils.js';

const BagIcon = ({ size = 20 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 8h14l-1.2 12.1a1 1 0 0 1-1 .9H7.2a1 1 0 0 1-1-.9L5 8Z" /><path d="M9 10V7a3 3 0 0 1 6 0v3" />
  </svg>
);

// Pot conseillé encore en stock pour une plante (pour les suggestions)
function bestPotFor(data, plant) {
  const pots = new Map(data.pots.map((p) => [p.id, p]));
  const combos = data.combos.filter((c) => c.plant_id === plant.id);
  const byPot = new Map(combos.map((c) => [c.pot_id, c]));
  const ranked = (data.advice?.[plant.id] || []).map((a) => byPot.get(a.pot_id)).filter(Boolean);
  return ranked.find((c) => pots.get(c.pot_id)?.stock_qty !== 0) || ranked[0] || combos[0];
}

export function ShareCompo() {
  const { plantId, potId } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [idx, setIdx] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [showAllPots, setShowAllPots] = useState(false);
  const [tab, setTab] = useState('care');
  const cart = useCart();

  useEffect(() => {
    api.catalog().then(setData).catch((e) => setError(e.message));
  }, []);
  useEffect(() => { setIdx(0); setQty(1); setAdded(false); window.scrollTo({ top: 0 }); }, [plantId, potId]);

  const plant = data?.plants.find((p) => p.id === Number(plantId));
  const pot = data?.pots.find((p) => p.id === Number(potId));
  const combo = data?.combos.find((c) => c.plant_id === Number(plantId) && c.pot_id === Number(potId));

  // Galerie : photo de cette composition, aperçu 3D du pot choisi, photo de la plante, autres vraies compositions
  const gallery = useMemo(() => {
    if (!plant || !pot || !combo) return [];
    const g = [];
    const seen = new Set();
    const push = (it) => { if (it.src && seen.has(it.src)) return; if (it.src) seen.add(it.src); g.push(it); };
    if (combo.image_url) push({ src: combo.image_url, label: t('Photo réelle') });
    push({ kind: '3d', label: t('Aperçu avec ce pot') });
    if (plantPhoto(plant)) push({ src: plantPhoto(plant), label: plant.image_url?.startsWith('/uploads/') ? t('Photo réelle') : t('Photo de la plante') });
    for (const c of data.combos) {
      if (c.plant_id === plant.id && c.image_url && c.pot_id !== pot.id) {
        const p2 = data.pots.find((x) => x.id === c.pot_id);
        push({ src: c.image_url, label: `${t('Avec le pot')} ${p2?.name || ''}` });
      }
    }
    return g;
  }, [data, plant, pot, combo]);

  // Pots proposés : dans l'ordre des conseils FIORA
  const potOptions = useMemo(() => {
    if (!plant) return [];
    const pots = new Map(data.pots.map((p) => [p.id, p]));
    const byPot = new Map(data.combos.filter((c) => c.plant_id === plant.id).map((c) => [c.pot_id, c]));
    const order = (data.advice?.[plant.id] || []).map((a) => a.pot_id);
    const ids = [...new Set([...order, ...byPot.keys()])];
    return ids.map((id) => ({ pot: pots.get(id), combo: byPot.get(id), advice: data.advice?.[plant.id]?.find((a) => a.pot_id === id) }))
      .filter((o) => o.pot && o.combo)
      .sort((a, b) => (a.pot.stock_qty === 0) - (b.pot.stock_qty === 0));
  }, [data, plant]);

  const similar = useMemo(() => {
    if (!plant) return [];
    return data.plants
      .filter((p) => p.id !== plant.id && p.category === plant.category && p.stock_qty > 0)
      .map((p) => ({ plant: p, combo: bestPotFor(data, p) }))
      .filter((x) => x.combo)
      .slice(0, 4);
  }, [data, plant]);

  useEffect(() => {
    if (!zoom) return;
    const on = (e) => {
      if (e.key === 'Escape') setZoom(false);
      if (e.key === 'ArrowRight') setIdx((i) => (i + 1) % gallery.length);
      if (e.key === 'ArrowLeft') setIdx((i) => (i - 1 + gallery.length) % gallery.length);
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [zoom, gallery.length]);

  if (error) return <div className="notice danger">{error}</div>;
  if (!data) return <div className="loading">{t('Chargement…')}</div>;
  if (!plant || !pot || !combo)
    return (
      <div className="notice">
        {t('Cette composition n’est plus disponible.')} <Link to="/boutique">{t('Voir toutes nos plantes →')}</Link>
      </div>
    );

  const cur = data.currency;
  const out = plant.stock_qty <= 0;
  const potOut = pot.stock_qty === 0;
  const maxQty = Math.max(1, Math.min(plant.stock_qty || 1, pot.stock_qty ?? 99));
  const rs = data.reviews?.[plant.id];
  const url = `${siteUrl(data.public_url)}/c/${plant.id}/${pot.id}`;
  const cat = CATEGORIES[plant.category];
  const tox = TOXICITY[plant.toxicity_level];
  const advice = data.advice?.[plant.id]?.find((a) => a.pot_id === pot.id);
  const current = gallery[Math.min(idx, gallery.length - 1)];
  const go = (d) => setIdx((i) => (i + d + gallery.length) % gallery.length);
  // le pot choisi est toujours visible parmi les vignettes
  const firstSix = potOptions.slice(0, 6);
  const curOpt = potOptions.find((o) => o.pot.id === pot.id);
  const shownPots = showAllPots ? potOptions : firstSix.some((o) => o.pot.id === pot.id) || !curOpt ? firstSix : [curOpt, ...firstSix.slice(0, 5)];
  const bestId = potOptions[0]?.pot.id;
  const prev = isAr() ? '›' : '‹';
  const next = isAr() ? '‹' : '›';

  const addToCart = () => {
    for (let i = 0; i < qty; i++) cart.add({ plant_id: plant.id, pot_id: pot.id });
    setAdded(true);
    setTimeout(() => setAdded(false), 2500);
  };

  const Visual = ({ item, big }) =>
    item?.kind === '3d' ? (
      <div className="pg-3d"><Compo3DImage plant={plant} pot={pot} height={big ? 560 : 420} /></div>
    ) : (
      <>
        <img src={item?.src} alt="" aria-hidden="true" className="pg-bg" />
        <img src={item?.src} alt={pname(plant)} className="pg-img" />
      </>
    );

  return (
    <div className="product-page">
      <nav className="crumbs" aria-label={t('Fil d’Ariane')}>
        <Link to="/">{t('Accueil')}</Link><span>{next}</span>
        <Link to="/boutique">{t('Boutique')}</Link><span>{next}</span>
        {cat && <><Link to={`/boutique?cat=${plant.category}`}>{cat.label}</Link><span>{next}</span></>}
        <strong>{pname(plant)}</strong>
      </nav>

      <div className="pp-grid">
        {/* ---------- Galerie ---------- */}
        <div className="pp-gallery">
          <div className="pg-main">
            <Visual item={current} />
            {current?.label && <span className="pg-label">📷 {current.label}</span>}
            <button className="pg-btn pg-zoom" onClick={() => setZoom(true)} aria-label={t('Agrandir')}>
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5M11 8v6M8 11h6" /></svg>
            </button>
            {gallery.length > 1 && (
              <>
                <button className="pg-btn pg-prev" onClick={() => go(-1)} aria-label={t('Précédente')}>{prev}</button>
                <button className="pg-btn pg-next" onClick={() => go(1)} aria-label={t('Suivante')}>{next}</button>
              </>
            )}
            {combo.featured && <span className="pg-ribbon">💚 {t('Coup de cœur FIORA')}</span>}
          </div>
          {gallery.length > 1 && (
            <div className="pg-thumbs">
              {gallery.map((g, i) => (
                <button key={i} className={i === idx ? 'active' : ''} onClick={() => setIdx(i)} aria-label={g.label}>
                  {g.kind === '3d' ? <PotPreview plant={plant} pot={pot} height={64} /> : <img src={g.src} alt="" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ---------- Fiche d'achat ---------- */}
        <div className="pp-info">
          <h1>{pname(plant)}</h1>
          <div className="pp-meta">
            {cat && <Link to={`/boutique?cat=${plant.category}`} className="pp-cat">{cat.icon} {cat.label}</Link>}
            <span className="muted">{t('Réf.')} : FIORA-{plant.id}-{pot.id}</span>
            {plant.latin_name && <em className="muted">{plant.latin_name}</em>}
          </div>
          {rs && <p className="pp-rating"><Stars value={rs.avg} /> <span className="muted small">{rs.avg} · {rs.count} {t('avis')}</span></p>}

          <div className="pp-price">
            <strong>{money(combo.price, cur)}</strong>
            <span className="muted small">{t('TTC · plante + pot + rempotage')}</span>
          </div>

          <div className="pp-badges">
            {out ? <span className="pp-stock out">{t('Produit épuisé')}</span>
              : plant.stock_qty === 1 ? <span className="pp-stock last">● {t('Dernière pièce !')}</span>
              : <span className="pp-stock ok">● {t('En stock')}</span>}
            {inSeason(plant) && <span className="pp-chip">🌸 {t('De saison')}</span>}
            {combo.label && <span className="pp-chip">{t(combo.label)}</span>}
          </div>

          {plant.description && !isAr() && <p className="pp-desc">{plant.description}</p>}

          {/* Choix du pot */}
          <div className="pp-pots">
            <div className="pp-section-title">
              <h3>{t('Choisissez votre pot')}</h3>
              <span className="muted small">{t('Pot choisi')} : <strong>{pot.name}</strong></span>
            </div>
            <div className="pot-options">
              {shownPots.map(({ pot: po, combo: c }) => {
                const on = po.id === pot.id;
                const off = po.stock_qty === 0;
                return (
                  <button
                    key={po.id}
                    className={`pot-opt${on ? ' on' : ''}${off ? ' off' : ''}`}
                    onClick={() => navigate(`/c/${plant.id}/${po.id}`, { replace: true })}
                    title={po.name}
                  >
                    {po.id === bestId && <span className="pot-opt-best">{t('Conseillé')}</span>}
                    <span className="pot-opt-img">
                      {c.image_url ? <img src={c.image_url} alt="" /> : po.image_url ? <img src={po.image_url} alt="" /> : <PotPreview pot={po} showPlant={false} fit height={56} />}
                    </span>
                    <span className="pot-opt-name">{po.name}</span>
                    <span className="pot-opt-price">{off ? t('Épuisé') : money(c.price, cur)}</span>
                  </button>
                );
              })}
            </div>
            {potOptions.length > 6 && (
              <button className="link-btn" onClick={() => setShowAllPots(!showAllPots)}>
                {showAllPots ? t('Voir moins') : t('Voir les {n} pots', { n: potOptions.length })}
              </button>
            )}
            {advice?.reasons?.length > 0 && !isAr() && (
              <ul className="pp-why">
                {advice.reasons.slice(0, 3).map((r) => <li key={r}>✓ {r}</li>)}
                {advice.warnings?.slice(0, 1).map((w) => <li key={w} className="warn">⚠ {w}</li>)}
              </ul>
            )}
          </div>

          {/* Quantité + panier */}
          <div className="pp-buy">
            <div className="qty">
              <button onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1 || out} aria-label="−">−</button>
              <span>{qty}</span>
              <button onClick={() => setQty((q) => Math.min(maxQty, q + 1))} disabled={qty >= maxQty || out} aria-label="+">+</button>
            </div>
            <button className={added ? 'btn primary pp-add done' : 'btn primary pp-add'} disabled={out || potOut} onClick={addToCart}>
              {out ? t('Produit épuisé') : potOut ? t('Ce pot est épuisé') : added ? `✓ ${t('Ajouté au panier')}` : <><BagIcon /> {t('Ajouter au panier')} · {money(combo.price * qty, cur)}</>}
            </button>
          </div>
          {added && <button className="btn pp-see-cart" onClick={openCart}>{t('Voir le panier et commander')} →</button>}

          <div className="pp-actions">
            <ShareButton url={url} title={`${plant.name} — ${money(combo.price, cur)} | FIORA`} />
            <Link to={`/dictionnaire/${plant.id}`} className="btn">📖 {t('Fiche d’entretien')}</Link>
          </div>

          <ul className="pp-trust">
            <li><span>🪴</span>{t('Rempotage et cailloux décoratifs inclus')}</li>
            <li><span>🎁</span>{t('Emballage cadeau disponible')}</li>
            <li><span>💬</span>{t('Conseils gratuits après l’achat')}</li>
            <li><span>💵</span>{t('Prix en dinars tunisiens (DT)')}</li>
          </ul>
        </div>
      </div>

      {/* ---------- Détails ---------- */}
      <section className="pp-details">
        <div className="pp-tabs" role="tablist">
          {[['care', t('Entretien')], ['pot', t('Le pot')], ['reviews', `${t('Avis')}${rs ? ` (${rs.count})` : ''}`]].map(([k, l]) => (
            <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'active' : ''} onClick={() => setTab(k)}>{l}</button>
          ))}
        </div>
        {tab === 'care' && (
          <div className="pp-care">
            {!isAr() && plant.light && <div><span>☀️</span><b>{t('Lumière')}</b><p>{plant.light}</p></div>}
            <div><span>{WATER_NEED[plant.water_need]?.icon || '💧'}</span><b>{t('Arrosage')}</b><p>{isAr() ? WATER_NEED[plant.water_need]?.label : plant.water_summer}</p></div>
            <div><span>🌱</span><b>{t('Entretien')}</b><p>{DIFFICULTY[plant.difficulty]}</p></div>
            {tox && <div><span>🐾</span><b>{t('Animaux & enfants')}</b><p>{tox.label}</p></div>}
            {!isAr() && plant.tunis_tips && <div className="wide"><span>🇹🇳</span><b>{t('Conseil pour le climat de Tunis')}</b><p>{plant.tunis_tips}</p></div>}
            <Link to={`/dictionnaire/${plant.id}`} className="link">{t('Voir la fiche d’entretien complète →')}</Link>
          </div>
        )}
        {tab === 'pot' && (
          <div className="pp-care">
            <div><span>🏺</span><b>{t('Pot')}</b><p>{pot.name}</p></div>
            <div><span>🎨</span><b>{t('Style')}</b><p>{POT_CATEGORIES[pot.category]?.long}</p></div>
            {pot.diameter_cm && <div><span>📏</span><b>{t('Diamètre')}</b><p>{pot.diameter_cm} cm</p></div>}
            <div><span>📐</span><b>{t('Taille')}</b><p>{SIZES[pot.size] ? t(SIZES[pot.size]) : pot.size}</p></div>
            <div><span>💧</span><b>{t('Trou de drainage')}</b><p>{pot.has_drainage ? t('Oui') : t('Non')}</p></div>
          </div>
        )}
        {tab === 'reviews' && <Reviews plantId={plant.id} allowForm={false} limit={6} />}
      </section>

      {similar.length > 0 && (
        <section className="pp-similar">
          <h2>{t('Vous aimerez aussi')}</h2>
          <div className="shop-grid cols-4">
            {similar.map(({ plant: p, combo: c }) => (
              <Link key={p.id} to={`/c/${p.id}/${c.pot_id}`} className="product mini">
                <span className="product-img">
                  {c.image_url || plantPhoto(p) ? <img src={c.image_url || plantPhoto(p)} alt="" loading="lazy" /> : <span className="product-emoji">{p.emoji || '🌿'}</span>}
                </span>
                <span className="product-body">
                  <span className="product-cat">{CATEGORIES[p.category]?.label}</span>
                  <span className="product-name">{pname(p)}</span>
                  <strong className="product-mini-price">{money(c.price, cur)}</strong>
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {zoom && createPortal(
        <div className="lightbox" onClick={() => setZoom(false)} role="dialog" aria-modal="true">
          <button className="lb-close" aria-label={t('Fermer')}>✕</button>
          <div className="lb-inner" onClick={(e) => e.stopPropagation()}>
            <Visual item={current} big />
            {gallery.length > 1 && (
              <>
                <button className="pg-btn pg-prev" onClick={() => go(-1)}>{prev}</button>
                <button className="pg-btn pg-next" onClick={() => go(1)}>{next}</button>
              </>
            )}
          </div>
          <span className="lb-count">{idx + 1} / {gallery.length}</span>
        </div>,
        document.body
      )}
    </div>
  );
}
