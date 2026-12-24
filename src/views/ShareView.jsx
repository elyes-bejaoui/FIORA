'use client';
import { useEffect, useState } from 'react';
import { t, pname } from '../i18n.js';
import { Link } from '../router.jsx';
import { useParams } from 'next/navigation';
import { api } from '../api.js';
import PotPreview, { CompositionImage, PlantThumb } from '../components/PotPreview.jsx';
import { useCart, openCart } from '../components/Cart.jsx';
import { isAr } from '../i18n.js';
import ShareButton from '../components/Share.jsx';
import Reviews from '../components/Reviews.jsx';
import Stars from '../components/Stars.jsx';
import { money, availability, DIFFICULTY, POT_CATEGORIES, WATER_NEED, inSeason, siteUrl } from '../utils.js';

function useCatalog() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api.catalog().then(setData).catch((e) => setError(e.message));
  }, []);
  return { data, error };
}

/** Page d'une composition à partager : /c/:plantId/:potId */
export function ShareCompo() {
  const { plantId, potId } = useParams();
  const { data, error } = useCatalog();
  const cart = useCart();

  if (error) return <div className="notice danger">{error}</div>;
  if (!data) return <div className="loading">{t("Chargement…")}</div>;
  const plant = data.plants.find((p) => p.id === Number(plantId));
  const pot = data.pots.find((p) => p.id === Number(potId));
  const combo = data.combos.find((c) => c.plant_id === Number(plantId) && c.pot_id === Number(potId));
  if (!plant || !pot || !combo)
    return (
      <div className="notice">
        {t('Cette composition n’est plus disponible.')} <Link to="/composer">{t('Voir toutes nos plantes →')}</Link>
      </div>
    );
  const av = availability(plant.stock_qty);
  const rs = data.reviews?.[plant.id];
  const url = `${siteUrl(data.public_url)}/c/${plant.id}/${pot.id}`;

  return (
    <div className="share-page">
      <div className="share-visual">
        <CompositionImage combo={combo} plant={plant} pot={pot} height={360} />
        {combo.image_url && <span className="photo-badge">{t("📷 Photo réelle")}</span>}
      </div>
      <div className="share-info">
        <p className="muted small">FIORA · Green Carthage by Elyes</p>
        <h1>{pname(plant)}</h1>
        <p className="muted">{t('en pot « {pot} »', { pot: pot.name })} — {POT_CATEGORIES[pot.category]?.long}</p>
        {rs && <p><Stars value={rs.avg} /> <span className="muted small">{rs.avg} · {rs.count} {t('avis')}</span></p>}
        <div className="preview-price">{money(combo.price, data.currency)}</div>
        <div className="badges">
          {combo.label && <span className="tag tag-premium">{t(combo.label)}</span>}
          {inSeason(plant) && <span className="badge ok">{t("🌸 De saison")}</span>}
          <span className={`badge ${av.cls}`}>{av.label}</span>
        </div>
        {plant.description && !isAr() && <p>{plant.description}</p>}
        <ul className="mini-care">
          {!isAr() && <li>{plant.light?.split('.')[0]}</li>}
          <li>{isAr() ? WATER_NEED[plant.water_need]?.label : plant.water_summer?.split('.')[0]}</li>
          <li>{t('Entretien')} : {DIFFICULTY[plant.difficulty]}</li>
          <li>{t("🪨 Rempotée avec terreau et cailloux décoratifs, prête à poser ou à offrir")}</li>
        </ul>
        <div className="row-btns">
          <button
            className="btn primary"
            disabled={plant.stock_qty <= 0}
            onClick={() => {
              cart.add({ plant_id: plant.id, pot_id: pot.id });
              openCart();
            }}
          >
            {plant.stock_qty <= 0 ? t('Épuisée') : t('🛒 Commander')}
          </button>
          <ShareButton url={url} title={`${plant.name} — ${money(combo.price, data.currency)} | FIORA`} />
        </div>
        <p className="small">
          <Link to={`/dictionnaire/${plant.id}`}>{t('Fiche d’entretien complète')}</Link> · <Link to={`/composer?plant=${plant.id}`}>{t('Choisir un autre pot')}</Link>
        </p>
      </div>
      <div className="share-reviews">
        <Reviews plantId={plant.id} allowForm={false} limit={6} />
      </div>
    </div>
  );
}

/** Page d'un pack à partager : /pack/:id */
export function SharePack() {
  const { id } = useParams();
  const { data, error } = useCatalog();
  const cart = useCart();

  if (error) return <div className="notice danger">{error}</div>;
  if (!data) return <div className="loading">{t("Chargement…")}</div>;
  const pk = data.packs?.find((p) => p.id === Number(id));
  if (!pk) return <div className="notice">{t('Ce pack n’est plus disponible.')} <Link to="/composer">{t('Voir toutes nos plantes →')}</Link></div>;
  const url = `${siteUrl(data.public_url)}/pack/${pk.id}`;

  return (
    <div className="share-page">
      <div className="share-visual pack-visual">
        {pk.image_url ? (
          <img src={pk.image_url} alt={pk.name} className="compo-photo" style={{ height: 360 }} />
        ) : (
          <PackCollage pack={pk} data={data} />
        )}
      </div>
      <div className="share-info">
        <p className="muted small">FIORA · {pk.is_coupe ? t('Coupe mixte') : t('Pack')}</p>
        <h1>{t(pk.name)}</h1>
        {pk.stock_qty === 1 && <span className="badge warn">{t('Dernière pièce')}</span>}
        <div className="preview-price">
          {money(pk.price, data.currency)}{' '}
          {pk.separate_price > pk.price && <s className="muted small">{money(pk.separate_price, data.currency)}</s>}
        </div>
        {pk.separate_price > pk.price && <span className="badge ok">{t('Tu économises {montant}', { montant: money(pk.separate_price - pk.price, data.currency) })}</span>}
        {pk.description && <p>{t(pk.description)}</p>}
        {pk.is_coupe && <p className="small">{t('Toutes les plantes dans :')} <strong>{pk.pot.name}</strong></p>}
        <ul className="pack-items">
          {pk.items.map((it) => {
            const p = data.plants.find((x) => x.id === it.plant_id);
            return (
              <li key={`${it.plant_id}-${it.pot_id}`}>
                <PlantThumb plant={p || { emoji: it.plant_emoji, image_url: it.plant_image }} size={40} /> {it.qty > 1 && `${it.qty} × `}{pname(p) || it.plant_name} {!pk.is_coupe && <span className="muted small">— {it.pot_name}</span>}
              </li>
            );
          })}
        </ul>
        <div className="row-btns">
          <button className="btn primary" disabled={!pk.available} onClick={() => { cart.add({ pack_id: pk.id }); openCart(); }}>
            {pk.available ? t('🛒 Commander le pack') : t('Momentanément indisponible')}
          </button>
          <ShareButton url={url} title={`${pk.name} — ${money(pk.price, data.currency)} | FIORA`} />
        </div>
      </div>
    </div>
  );
}

/** Coupe mixte dessinée : les plantes regroupées au-dessus d'un seul pot. */
export function CoupeVisual({ pack, data, height = 300 }) {
  const plants = pack.items.flatMap((it) => {
    const p = data.plants?.find((x) => x.id === it.plant_id) || { name: it.plant_name, emoji: it.plant_emoji, image_url: it.plant_image };
    return Array.from({ length: Math.min(it.qty, 3) }, () => p);
  }).slice(0, 7);
  const size = Math.round(height * (plants.length > 4 ? 0.24 : 0.3));
  return (
    <div className="coupe-visual" style={{ height }}>
      <div className="coupe-plants">
        {plants.map((p, i) => <PlantThumb key={i} plant={p} size={size} />)}
      </div>
      <div className="coupe-pot"><PotPreview pot={pack.pot} showPlant={false} fit height={Math.round(height * 0.42)} /></div>
    </div>
  );
}

export function PackCollage({ pack, data, height = 300 }) {
  if (pack.is_coupe && pack.pot) return <CoupeVisual pack={pack} data={data} height={height} />;
  return (
    <div className="pack-collage" style={{ minHeight: height }}>
      {pack.items.slice(0, 4).map((it) => {
        const plant = data.plants.find((x) => x.id === it.plant_id);
        const pot = data.pots.find((x) => x.id === it.pot_id);
        const combo = data.combos.find((c) => c.plant_id === it.plant_id && c.pot_id === it.pot_id);
        return <CompositionImage key={`${it.plant_id}-${it.pot_id}`} combo={combo} plant={plant} pot={pot} height={height * 0.55} />;
      })}
    </div>
  );
}
