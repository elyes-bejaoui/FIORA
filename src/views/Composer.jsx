'use client';
import Icon from '../components/icons.jsx';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from '../router.jsx';
import { api } from '../api.js';
import PotPreview, { CompositionImage, PlantThumb } from '../components/PotPreview.jsx';
import Pot3D from '../components/Pot3D.jsx';
import { useCart, openCart } from '../components/Cart.jsx';
import { isAr, t, pname } from '../i18n.js';
import ShareButton from '../components/Share.jsx';
import Reviews from '../components/Reviews.jsx';
import Modal from '../components/Modal.jsx';
import { PackCollage } from './ShareView.jsx';
import PlacementScene, { PLACEMENTS, placementOf } from '../components/PlacementScene.jsx';
import { money, CATEGORIES, SIZES, DIFFICULTY, POT_CATEGORIES, WATER_NEED, norm, inSeason, siteUrl } from '../utils.js';

/** Plantes en boutique qui vont le mieux avec ce pot. */
function idealPlants(pot, plants) {
  if (!pot?.best_for) return [];
  const names = pot.best_for.split('|').map((n) => n.trim().toLowerCase()).filter(Boolean);
  return plants.filter((p) => p.stock_qty > 0 && names.some((n) => p.name.toLowerCase().includes(n)));
}

/** Regroupe les pots par modèle : chaque modèle = ses couleurs au choix. */
function groupPots(pots) {
  const map = new Map();
  for (const p of pots) {
    const key = p.model || p.name;
    if (!map.has(key)) map.set(key, { key, name: p.model || p.name, variants: [] });
    map.get(key).variants.push(p);
  }
  return [...map.values()];
}

/** Cartes cliquables : Entrée ou Espace comme un vrai bouton. */
const onKey = (fn) => (e) => {
  if (e.target !== e.currentTarget || (e.key !== 'Enter' && e.key !== ' ')) return;
  e.preventDefault();
  fn();
};

/** Pastille de couleur (moitié motif pour les pots décorés). */
function Swatch({ pot, selected, onClick, size = 26 }) {
  const out = pot.stock_qty != null && pot.stock_qty <= 0;
  const two = pot.pattern && pot.pattern !== 'none';
  return (
    <button
      type="button"
      className={`swatch ${selected ? 'on' : ''} ${out ? 'out' : ''}`}
      style={{ width: size, height: size, background: two ? `linear-gradient(135deg, ${pot.color} 50%, ${pot.accent} 50%)` : pot.color }}
      title={`${pot.color_name || pot.name}${out ? ` — ${t('Épuisé')}` : ''}`}
      aria-label={pot.color_name || pot.name}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
    />
  );
}

/** Catalogue des pots (à gauche). */
function PotCatalog({ data, plantId, potId, onPick }) {
  const plantName = data.plants.find((p) => p.id === plantId)?.name?.toLowerCase();
  const [cat, setCat] = useState('all');
  const advice = (plantId && data.advice?.[plantId]) || [];
  const advised = new Set(advice.slice(0, 2).map((a) => a.pot_id));
  const groups = groupPots(data.pots.filter((p) => cat === 'all' || p.category === cat));
  return (
    <div className="catalog">
      <div className="catalog-chips">
        <button className={cat === 'all' ? 'chip active' : 'chip'} onClick={() => setCat('all')}>{t('Tous')}</button>
        {Object.entries(POT_CATEGORIES).map(([k, v]) => (
          <button key={k} className={cat === k ? 'chip active' : 'chip'} onClick={() => setCat(k)}>{t(v.label)}</button>
        ))}
      </div>
      <div className="catalog-list">
        {groups.map((g) => {
          const shown = g.variants.find((v) => v.id === potId) || g.variants.find((v) => v.stock_qty == null || v.stock_qty > 0) || g.variants[0];
          const combo = data.combos.find((c) => c.plant_id === plantId && c.pot_id === shown.id);
          const bad = combo?.fit.level === 'attention';
          const isAdvised = g.variants.some((v) => advised.has(v.id));
          const ideal = idealPlants(shown, data.plants);
          const loves = plantName && ideal.some((p) => p.name.toLowerCase() === plantName);
          const selected = g.variants.some((v) => v.id === potId);
          return (
            <div key={g.key} className={`cat-card pot ${selected ? 'selected' : ''} ${bad ? 'dim' : ''}`} onClick={() => onPick(shown.id)} onKeyDown={onKey(() => onPick(shown.id))} role="button" tabIndex={0}>
              <div className="cat-visual">
                {shown.image_url ? <img src={shown.image_url} alt="" /> : <PotPreview pot={shown} showPlant={false} height={62} fit />}
              </div>
              <div className="cat-info">
                {isAdvised && <span className="cat-flag">{t('Conseillé')}</span>}
                <strong title={g.name}>{g.name}</strong>
                <span className="muted small">{SIZES[shown.size]}{bad ? `, ${t('déconseillé')}` : ''}</span>
                {g.variants.length > 1 && (
                  <div className="swatches">
                    {g.variants.map((v) => <Swatch key={v.id} pot={v} size={20} selected={v.id === potId} onClick={() => onPick(v.id)} />)}
                  </div>
                )}
                {ideal.length > 0 && (
                  <span className={`cat-ideal ${loves ? 'on' : ''}`}>
                    {ideal.slice(0, 3).map((p) => pname(p)).join(', ')}
                  </span>
                )}
                {combo && <span className="cat-price">{money(combo.price, data.currency)}</span>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Regroupe les plantes par variétés (couleurs, port). */
function groupPlants(plants) {
  const map = new Map();
  for (const p of plants) {
    const key = p.model || p.name;
    if (!map.has(key)) map.set(key, { key, name: p.model || p.name, variants: [] });
    map.get(key).variants.push(p);
  }
  return [...map.values()];
}
const withPhoto = (g, p) => (p.image_url || p.wiki_image ? p : g.variants.find((v) => v.image_url || v.wiki_image) || p);

/** Pastille de variété de plante. */
function PlantSwatch({ plant, selected, onClick, size = 22 }) {
  const out = plant.stock_qty <= 0;
  return (
    <button
      type="button"
      className={`swatch ${selected ? 'on' : ''} ${out ? 'out' : ''}`}
      style={{ width: size, height: size, background: plant.swatch || '#5a9a40' }}
      title={`${plant.variant_name || plant.name}${plant.habit ? ` (${t(plant.habit)})` : ''}${out ? ` — ${t('Épuisé')}` : ''}`}
      aria-label={plant.variant_name || plant.name}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
    />
  );
}

/** Catalogue des plantes (à droite). */
function PlantCatalog({ data, plantId, onPick }) {
  const [cat, setCat] = useState('all');
  const [q, setQ] = useState('');
  const [all, setAll] = useState(false);
  const month = new Date().getMonth() + 1;
  const groups = useMemo(() => {
    const nq = norm(q);
    return groupPlants(data.plants).filter(
      (g) =>
        (cat === 'all' || g.variants[0].category === cat) &&
        (all || g.variants.some((p) => p.stock_qty > 0)) &&
        (!nq || g.variants.some((p) => [p.name, p.latin_name, p.arabic_name, p.model].some((f) => norm(f).includes(nq)))),
    );
  }, [data, cat, q, all]);
  return (
    <div className="catalog">
      <input type="search" className="catalog-search" placeholder={t('🔍 Rechercher')} value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="catalog-chips">
        <button className={cat === 'all' ? 'chip active' : 'chip'} onClick={() => setCat('all')}>{t('Toutes')}</button>
        {Object.entries(CATEGORIES).map(([k, v]) =>
          data.plants.some((p) => p.category === k) ? (
            <button key={k} className={cat === k ? 'chip active' : 'chip'} onClick={() => setCat(k)}>{t(v.label)}</button>
          ) : null,
        )}
      </div>
      <div className="catalog-grid">
        {groups.map((g) => {
          const shown = g.variants.find((v) => v.id === plantId) || g.variants.find((v) => v.stock_qty > 0) || g.variants[0];
          const inStock = g.variants.some((v) => v.stock_qty > 0);
          return (
            <div key={g.key} role="button" tabIndex={0} className={`cat-card plant ${g.variants.some((v) => v.id === plantId) ? 'selected' : ''} ${inStock ? '' : 'dim'}`} onClick={() => onPick(shown.id)} onKeyDown={onKey(() => onPick(shown.id))}>
              {inSeason(shown, month) && <span className="cat-flag">{t('De saison')}</span>}
              <PlantThumb plant={withPhoto(g, shown)} size={92} className="square" />
              <strong>{g.variants.length > 1 ? g.name : pname(shown)}</strong>
              {g.variants.length > 1 && (
                <div className="swatches center">
                  {g.variants.map((v) => <PlantSwatch key={v.id} plant={v} size={16} selected={v.id === plantId} onClick={() => onPick(v.id)} />)}
                </div>
              )}
              <span className={`stock-dot ${shown.stock_qty <= 0 ? 'out' : shown.stock_qty === 1 ? 'last' : ''}`}>
                {!inStock ? t('Épuisé') : shown.stock_qty <= 0 ? t('Cette variété : épuisée') : shown.stock_qty === 1 ? t('Dernière') : t('En stock')}
              </span>
            </div>
          );
        })}
        {groups.length === 0 && <p className="muted small">{t('Aucune plante.')}</p>}
      </div>
      {!all && data.plants.some((p) => p.stock_qty <= 0) && (
        <button className="link small" onClick={() => setAll(true)}>{t('Voir les épuisées')}</button>
      )}
    </div>
  );
}

export default function Composer() {
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [plantId, setPlantId] = useState(Number(params.get('plant')) || null);
  const [potId, setPotId] = useState(Number(params.get('pot')) || null);
  const [sheet, setSheet] = useState(null); // 'pots' | 'plants' (téléphone)
  const [flash, setFlash] = useState(null); // panneau mis en évidence (ordinateur)
  const [showPhoto, setShowPhoto] = useState(false);
  const [placeOpen, setPlaceOpen] = useState(false);
  const [added, setAdded] = useState(false);
  const cart = useCart();
  const wide = typeof window !== 'undefined' && window.matchMedia('(min-width: 1000px)').matches;

  useEffect(() => {
    api.catalog().then(setData).catch((e) => setError(e.message));
  }, []);

  const plants = data?.plants ?? [];
  const pots = data?.pots ?? [];

  // Au départ : une composition coup de cœur, sinon la première plante en stock
  useEffect(() => {
    if (!data || plantId) return;
    const fav = data.combos.find((c) => c.featured && plants.find((p) => p.id === c.plant_id)?.stock_qty > 0);
    const first = fav ? fav.plant_id : plants.find((p) => p.stock_qty > 0)?.id;
    if (first) {
      setPlantId(first);
      if (fav) setPotId(fav.pot_id);
    }
  }, [data]); // eslint-disable-line react-hooks/exhaustive-deps

  const plant = plants.find((p) => p.id === plantId);
  const pot = pots.find((p) => p.id === potId);
  const combo = data?.combos.find((c) => c.plant_id === plantId && c.pot_id === potId);
  const advice = (plantId && data?.advice?.[plantId]) || [];
  const best = advice[0];
  const bestPot = pots.find((p) => p.id === best?.pot_id);
  const variants = pot ? pots.filter((p) => (p.model || p.name) === (pot.model || pot.name)) : [];
  const plantVariants = plant ? plants.filter((p) => (p.model || p.name) === (plant.model || plant.name)) : [];

  // Pot conseillé automatiquement
  useEffect(() => {
    if (data && plantId && !potId && best) setPotId(best.pot_id);
  }, [data, plantId, potId, best]);

  useEffect(() => {
    if (plantId) setParams({ plant: String(plantId), ...(potId ? { pot: String(potId) } : {}) }, { replace: true });
    setShowPhoto(false);
  }, [plantId, potId]); // eslint-disable-line react-hooks/exhaustive-deps

  const choosePlant = (id) => {
    const next = plants.find((p) => p.id === id);
    const sameModel = plant && next && (next.model || next.name) === (plant.model || plant.name);
    setPlantId(id);
    if (!sameModel) setPotId(null);
    setSheet(null);
  };
  const choosePot = (id) => {
    setPotId(id);
    setSheet(null);
  };
  const open = (which) => {
    if (wide) {
      setFlash(which);
      setTimeout(() => setFlash(null), 900);
    } else setSheet(which);
  };

  if (error) return <div className="notice danger">{t('Impossible de charger le catalogue')} : {error}</div>;
  if (!data) return <div className="loading">{t('Chargement des plantes…')}</div>;

  const featured = data.combos.filter((c) => c.featured);
  const place = plant ? PLACEMENTS[placementOf(plant).key] : null;

  return (
    <div className="composer studio-page">
      <div className="studio">
        {/* ------------------------- Pots (gauche) ------------------------- */}
        <aside className={`studio-panel left ${flash === 'pots' ? 'flash' : ''}`}>
          <h2>{t('Pots')}</h2>
          <PotCatalog data={data} plantId={plantId} potId={potId} onPick={choosePot} />
        </aside>

        {/* --------------------- Composition (milieu) --------------------- */}
        <section className="studio-stage">
          <div className="stage-visual">
            {showPhoto && combo?.image_url ? (
              <img src={combo.image_url} alt="" className="stage-photo" />
            ) : (
              <Pot3D plant={plant} pot={pot} height={wide ? 430 : 340} onPotClick={() => open('pots')} onPlantClick={() => open('plants')} />
            )}
            {combo?.image_url && (
              <button className="stage-toggle" onClick={() => setShowPhoto(!showPhoto)}>{showPhoto ? '3D' : t('📷 Photo réelle')}</button>
            )}
            <span className="stage-hint">↔ {t('Glisse pour tourner')}</span>
          </div>

          <div className="stage-pickers">
            <button className="picker" onClick={() => open('plants')}>
              <PlantThumb plant={plant} size={38} />
              <span><small>{t('Plante')}</small><strong>{plant ? plant.model || pname(plant) : t('Choisir')}</strong></span>
            </button>
            <span className="picker-plus">+</span>
            <button className="picker" onClick={() => open('pots')}>
              {pot ? <PotPreview pot={pot} showPlant={false} height={30} fit /> : <span className="picker-empty"><Icon name="pot" /></span>}
              <span><small>{t('Pot')}</small><strong>{pot ? pot.model || pot.name : t('Choisir')}</strong></span>
            </button>
          </div>

          {plantVariants.length > 1 && (
            <div className="stage-colors">
              <span className="muted small">{t('Variété')} : <strong>{plant.variant_name || pname(plant)}</strong>{plant.habit ? ` · ${t(plant.habit === 'retombant' ? '↓ retombante' : '↑ grimpante')}` : ''}</span>
              <div className="swatches">
                {plantVariants.map((v) => <PlantSwatch key={v.id} plant={v} selected={v.id === plantId} onClick={() => setPlantId(v.id)} size={30} />)}
              </div>
            </div>
          )}

          {variants.length > 1 && (
            <div className="stage-colors">
              <span className="muted small">{t('Couleur')} : <strong>{pot.color_name || pot.name}</strong></span>
              <div className="swatches">
                {variants.map((v) => <Swatch key={v.id} pot={v} selected={v.id === potId} onClick={() => setPotId(v.id)} size={30} />)}
              </div>
            </div>
          )}

          {pot && idealPlants(pot, plants).length > 0 && (
            <div className="stage-ideal">
              <span className="muted small">{t('Va très bien avec')} :</span>
              {idealPlants(pot, plants).slice(0, 6).map((p) => (
                <button key={p.id} className={`ideal-chip ${p.id === plantId ? 'on' : ''}`} onClick={() => setPlantId(p.id)} title={pname(p)}>
                  <PlantThumb plant={p} size={26} /> {pname(p)}
                </button>
              ))}
            </div>
          )}

          {plant && pot && combo && (
            <>
              <div className="stage-buy">
                <div className="stage-price">{money(combo.price, data.currency)}</div>
                <button
                  className="btn primary big"
                  disabled={plant.stock_qty <= 0 || (pot.stock_qty != null && pot.stock_qty <= 0)}
                  onClick={() => {
                    cart.add({ plant_id: plant.id, pot_id: pot.id });
                    setAdded(true);
                    setTimeout(() => setAdded(false), 1600);
                  }}
                >
                  {plant.stock_qty <= 0 || (pot.stock_qty != null && pot.stock_qty <= 0) ? t('Épuisé') : added ? t('✓ Ajoutée') : t('🛒 Ajouter au panier')}
                </button>
                <ShareButton
                  className="btn ghost"
                  url={`${siteUrl(data.public_url)}/c/${plant.id}/${pot.id}`}
                  title={`${plant.name} en pot « ${pot.name} » — ${money(combo.price, data.currency)} | FIORA`}
                />
              </div>

              <div className="stage-tags">
                {best?.pot_id === potId || variants.some((v) => v.id === best?.pot_id) ? (
                  <span className="badge ok">{t('Pot idéal')}</span>
                ) : (
                  bestPot && (
                    <button className="badge warn as-btn" onClick={() => setPotId(bestPot.id)}>
                      💡 {t('Conseillé')} : {bestPot.model || bestPot.name}
                    </button>
                  )
                )}
                {combo.fit.level === 'attention' && <span className="badge danger">{t(combo.fit.label)}</span>}
                {combo.label && <span className="tag tag-premium">{t(combo.label)}</span>}
              </div>

              <div className="stage-icons">
                <span title={t('Arrosage')}>{t(WATER_NEED[plant.water_need]?.label || 'Arrosage moyen')}</span>
                <span>{t('Entretien')} : {DIFFICULTY[plant.difficulty]}</span>
                <button className="as-link" onClick={() => setPlaceOpen(true)}>{t(place.short)}</button>
                <Link to={`/dictionnaire/${plant.id}`}>{t('Fiche')}</Link>
              </div>
            </>
          )}
          {!plant && <p className="muted center">{t('Choisis une plante')}</p>}
        </section>

        {/* ------------------------ Plantes (droite) ------------------------ */}
        <aside className={`studio-panel right ${flash === 'plants' ? 'flash' : ''}`}>
          <h2>{t('Plantes')}</h2>
          <PlantCatalog data={data} plantId={plantId} onPick={choosePlant} />
        </aside>
      </div>

      {/* Téléphone : catalogues en fenêtre */}
      {sheet && (
        <div className="sheet-backdrop" onClick={() => setSheet(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-head">
              <strong>{sheet === 'pots' ? t('Choisis ton pot') : t('Choisis ta plante')}</strong>
              <button className="btn ghost icon-btn" aria-label={t('Fermer')} onClick={() => setSheet(null)}>✕</button>
            </div>
            {sheet === 'pots' ? (
              <PotCatalog data={data} plantId={plantId} potId={potId} onPick={choosePot} />
            ) : (
              <PlantCatalog data={data} plantId={plantId} onPick={choosePlant} />
            )}
          </div>
        </div>
      )}

      {placeOpen && plant && (
        <Modal title={t('📍 Où la placer')} onClose={() => setPlaceOpen(false)}>
          <PlacementScene plant={plant} pot={pot} compact />
        </Modal>
      )}

      {featured.length > 0 && (
        <section>
          <h2 className="section-title">{t('💚 Coups de cœur')}</h2>
          <div className="hscroll">
            {featured.map((c) => {
              const p = plants.find((x) => x.id === c.plant_id);
              const po = pots.find((x) => x.id === c.pot_id);
              if (!p || !po) return null;
              return (
                <button
                  key={`${c.plant_id}-${c.pot_id}`}
                  className="featured-card"
                  onClick={() => {
                    setPlantId(p.id);
                    setPotId(po.id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                >
                  <CompositionImage combo={c} plant={p} pot={po} height={120} />
                  <strong>{pname(p)}</strong>
                  <span className="price">{money(c.price, data.currency)}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {data.packs?.some((pk) => pk.is_coupe) && (
        <section id="coupes">
          <h2 className="section-title">{t('🌵 Coupes de plantes grasses')}</h2>
          <p className="muted small">{t('Plusieurs cactus, aloès et succulentes plantés ensemble dans une seule coupe, prêts à poser.')}</p>
          <div className="pack-grid">
            {data.packs.filter((pk) => pk.is_coupe).map((pk) => <PackCard key={pk.id} pk={pk} data={data} cart={cart} />)}
          </div>
        </section>
      )}

      {data.packs?.some((pk) => !pk.is_coupe) && (
        <section>
          <h2 className="section-title">
            {t('🎁 Packs')} <Link to="/cadeaux" className="link small">{t('Idées cadeaux →')}</Link>
          </h2>
          <div className="pack-grid">
            {data.packs.filter((pk) => !pk.is_coupe).map((pk) => <PackCard key={pk.id} pk={pk} data={data} cart={cart} />)}
          </div>
        </section>
      )}

      <Reviews plants={plants} title={t('⭐ Avis clients')} limit={6} />

    </div>
  );
}

/** Carte d'un pack ou d'une coupe mixte. */
function PackCard({ pk, data, cart }) {
  return (
    <div className="pack-card">
      <Link to={`/pack/${pk.id}`} className="plain">
        {pk.image_url ? <img src={pk.image_url} alt="" className="compo-photo" style={{ height: 150 }} /> : <PackCollage pack={pk} data={data} height={150} />}
        <strong>{t(pk.name)}</strong>
      </Link>
      {pk.is_coupe && <span className="muted small">{pk.items.map((i) => `${i.qty > 1 ? `${i.qty}× ` : ''}${i.plant_name}`).join(' · ')}</span>}
      <div>
        <span className="price">{money(pk.price, data.currency)}</span>{' '}
        {pk.separate_price > pk.price && <s className="muted small">{money(pk.separate_price, data.currency)}</s>}
      </div>
      <button className="btn primary small-btn" disabled={!pk.available} onClick={() => { cart.add({ pack_id: pk.id }); openCart(); }}>
        {pk.available ? t('Ajouter au panier') : t('Indisponible')}
      </button>
    </div>
  );
}
