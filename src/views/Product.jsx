'use client';
// =====================================================================
// Page produit (style épuré) : /c/:plantId/:potId
// Grandes photos à gauche ; à droite : nom, prix, choix du pot, ajouter au panier.
// L'admin peut changer le prix (✎).
// =====================================================================
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from '../router.jsx';
import { usePathname } from 'next/navigation';
import { api } from '../api.js';
import { t, pname } from '../i18n.js';
import PotPreview, { Compo3DImage, plantPhoto } from '../components/PotPreview.jsx';
import { useCart, openCart } from '../components/Cart.jsx';
import ShareButton from '../components/Share.jsx';
import PriceEdit, { withPrice } from '../components/PriceEdit.jsx';
import { FavButton } from '../components/Favorites.jsx';
import { BagIcon, ProductImage, productsFrom } from './Shop.jsx';
import { money, DIFFICULTY, WATER_NEED, TOXICITY, siteUrl } from '../utils.js';

export function ShareCompo() {
  const [, , plantId, potId] = usePathname().split('/'); // suit le changement de pot sans recharger la page
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [added, setAdded] = useState(false);
  const [allPots, setAllPots] = useState(false);
  const cart = useCart();

  useEffect(() => { api.catalog().then(setData).catch((e) => setError(e.message)); }, []);
  useEffect(() => { window.scrollTo({ top: 0 }); }, [plantId]);
  useEffect(() => setAdded(false), [plantId, potId]);

  // Nouveau pot choisi : la galerie (à glisser sur téléphone) montre ce pot, pas la photo de la plante
  const galleryRef = useRef(null);
  const seen = useRef({ plantId, potId });
  useEffect(() => {
    const samePlant = seen.current.plantId === plantId;
    const changed = seen.current.potId !== potId;
    seen.current = { plantId, potId };
    const box = galleryRef.current;
    if (!box) return;
    if (!samePlant) box.scrollTo({ left: 0 });
    else if (changed) {
      const el = combo?.image_url ? box.firstElementChild : box.querySelector('.d3');
      box.scrollBy({ left: el.getBoundingClientRect().left - box.getBoundingClientRect().left });
    }
  }, [plantId, potId]); // eslint-disable-line react-hooks/exhaustive-deps

  const plant = data?.plants.find((p) => p.id === Number(plantId));
  const pot = data?.pots.find((p) => p.id === Number(potId));
  const combo = data?.combos.find((c) => c.plant_id === Number(plantId) && c.pot_id === Number(potId));

  // Photos : cette composition, aperçu 3D, photo de la plante
  const gallery = useMemo(() => {
    if (!plant || !pot || !combo) return [];
    const g = [];
    // Vraie photo à gauche, aperçu 3D à droite
    const pp = plantPhoto(plant);
    const real = combo.image_url || pp;
    if (real) g.push({ src: real });
    g.push({ kind: '3d' });
    if (combo.image_url && pp && pp !== combo.image_url) g.push({ src: pp });
    return g;
  }, [data, plant, pot, combo]);

  // Pots proposés, dans l'ordre des conseils FIORA
  const potOptions = useMemo(() => {
    if (!plant) return [];
    const pots = new Map(data.pots.map((p) => [p.id, p]));
    const byPot = new Map(data.combos.filter((c) => c.plant_id === plant.id).map((c) => [c.pot_id, c]));
    const order = (data.advice?.[plant.id] || []).map((a) => a.pot_id);
    return [...new Set([...order, ...byPot.keys()])]
      .map((id) => ({ pot: pots.get(id), combo: byPot.get(id) }))
      .filter((o) => o.pot && o.combo)
      .sort((a, b) => (a.pot.stock_qty === 0) - (b.pot.stock_qty === 0));
  }, [data, plant]);

  // Pots regroupés par modèle (« Pot boule émaillé — Vert » → modèle « Pot boule émaillé », couleur « Vert »)
  const models = useMemo(() => {
    const m = new Map();
    for (const o of potOptions) {
      const [base, variant] = o.pot.name.split(/\s+[—–-]\s+/);
      const key = base.trim().toLowerCase();
      if (!m.has(key)) m.set(key, { key, name: base.trim(), options: [] });
      m.get(key).options.push({ ...o, variant: (variant || o.pot.color_name || base).trim() });
    }
    return [...m.values()];
  }, [potOptions]);

  const similar = useMemo(() => {
    if (!plant) return [];
    return productsFrom(data).filter((p) => p.plant.id !== plant.id && p.plant.category === plant.category && p.stock > 0).slice(0, 4);
  }, [data, plant]);

  if (error) return <div className="notice danger">{error}</div>;
  if (!data) return <div className="loading">{t('Chargement…')}</div>;
  if (!plant || !pot || !combo)
    return <div className="notice">{t('Cette composition n’est plus disponible.')} <Link to="/boutique">{t('Voir toutes nos plantes →')}</Link></div>;

  const cur = data.currency;
  const out = plant.stock_qty <= 0;
  const potOut = pot.stock_qty === 0;
  const tox = TOXICITY[plant.toxicity_level];
  const url = `${siteUrl(data.public_url)}/c/${plant.id}/${pot.id}`;
  const savePrice = (price) => setData((d) => withPrice(d, plant.id, pot.id, price));

  const addToCart = () => {
    cart.add({ plant_id: plant.id, pot_id: pot.id });
    setAdded(true);
  };

  return (
    <div className="bk-pp">
      <div className="bk-pp-top">
      <div className="bk-pp-gallery" ref={galleryRef}>
        {gallery.map((g, i) => (
          <div key={i} className={g.kind === '3d' ? 'bk-pp-photo d3' : 'bk-pp-photo'}>
            {g.kind === '3d' ? <Compo3DImage plant={plant} pot={pot} height={560} /> : <img src={g.src} alt={pname(plant)} />}
          </div>
        ))}
      </div>

      <aside className="bk-pp-info">
        {out ? <span className="bk-pp-tag">{t('Épuisé')}</span> : plant.stock_qty === 1 ? <span className="bk-pp-tag">{t('Dernière pièce')}</span> : null}
        <div className="bk-pp-head">
          <h1>{pname(plant)}</h1>
          <PriceEdit key={pot.id} combo={combo} cur={cur} className="bk-pp-price" onSaved={savePrice} />
          <FavButton plantId={plant.id} className="bk-fav inline" />
        </div>

        {(() => {
          const curModel = models.find((m) => m.options.some((o) => o.pot.id === pot.id)) || models[0];
          const curVariant = curModel?.options.find((o) => o.pot.id === pot.id);
          const shown = allPots ? models : models.slice(0, 8).concat(models.slice(8).filter((m) => m === curModel));
          const pick = (m) => {
            const o = m.options.find((x) => x.pot.stock_qty !== 0) || m.options[0];
            navigate(`/c/${plant.id}/${o.pot.id}`, { replace: true });
          };
          return (
            <>
              <div className="bk-pp-label">{t('Modèle de pot')} : <strong>{curModel?.name}</strong></div>
              <div className="bk-pp-pots">
                {shown.map((m) => {
                  const on = m === curModel;
                  const o = on ? curVariant : m.options.find((x) => x.pot.stock_qty !== 0) || m.options[0];
                  const off = m.options.every((x) => x.pot.stock_qty === 0);
                  return (
                    <button key={m.key} className={`bk-swatch${on ? ' on' : ''}${off ? ' off' : ''}`} onClick={() => pick(m)} title={m.name}>
                      {o.pot.image_url ? <img src={o.pot.image_url} alt="" /> : <PotPreview pot={o.pot} showPlant={false} fit height={48} />}
                      {m.options.length > 1 && <span className="bk-swatch-n">{m.options.length}</span>}
                    </button>
                  );
                })}
                {models.length > 8 && (
                  <button className="bk-swatch more" onClick={() => setAllPots(!allPots)}>{allPots ? '−' : `+${models.length - 8}`}</button>
                )}
              </div>
              {curModel && curModel.options.length > 1 && (
                <>
                  <div className="bk-pp-label">{t('Couleur')} : <strong>{curVariant?.variant}</strong></div>
                  <div className="bk-colors">
                    {curModel.options.map((o) => {
                      const off = o.pot.stock_qty === 0;
                      const plain = !o.pot.pattern || o.pot.pattern === 'none';
                      return (
                        <button
                          key={o.pot.id}
                          className={`bk-color${o.pot.id === pot.id ? ' on' : ''}${off ? ' off' : ''}`}
                          onClick={() => navigate(`/c/${plant.id}/${o.pot.id}`, { replace: true })}
                          title={`${o.variant}${off ? ` · ${t('Épuisé')}` : ''}`}
                          aria-label={o.variant}
                        >
                          {plain ? <span style={{ background: o.pot.color }} /> : <span className="pat"><PotPreview pot={o.pot} showPlant={false} fit height={34} /></span>}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </>
          );
        })()}

        <button className={added ? 'bk-btn big done' : 'bk-btn big'} disabled={out || potOut} onClick={added ? openCart : addToCart}>
          {out ? t('Épuisé') : potOut ? t('Ce pot est épuisé') : added ? `✓ ${t('Voir le panier')}` : t('Ajouter au panier')}
        </button>

        <ul className="bk-pp-lines">
          <li>{t('Rempotage inclus')}</li>
          <li>{t('Arrosage')} : {WATER_NEED[plant.water_need]?.label || '—'}</li>
          {DIFFICULTY[plant.difficulty] && <li>{t('Entretien')} : {t(DIFFICULTY[plant.difficulty])}</li>}
          {tox && <li>{t('Enfants et animaux')} : {t(tox.label)}</li>}
        </ul>

        <div className="bk-pp-links">
          <Link to={`/dictionnaire/${plant.id}`}>{t('Fiche d’entretien')}</Link>
          <ShareButton url={url} title={`${plant.name} — ${money(combo.price, cur)} | FIORA`} className="bk-link" />
        </div>
      </aside>
      </div>

      {similar.length > 0 && (
        <section className="bk-pp-similar">
          <h2>{t('Vous aimerez aussi')}</h2>
          <div className="bk-grid cols-4">
            {similar.map((p) => (
              <Link key={p.plant.id} to={`/c/${p.plant.id}/${p.pot.id}`} className="bk-card">
                <span className="bk-img"><ProductImage src={p.photo} alt={pname(p.plant)} emoji={p.plant.emoji} /><FavButton plantId={p.plant.id} /></span>
                <span className="bk-info">
                  <span className="bk-name">{pname(p.plant)}</span>
                  <span className="bk-price">{money(p.price, cur)}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
