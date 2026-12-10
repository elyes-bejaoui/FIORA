import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { isAr, t, pname } from '../i18n.js';
import { CompositionImage, PlantPhoto } from '../components/PotPreview.jsx';
import { useCart, openCart } from '../components/Cart.jsx';
import { PLACEMENTS, placementOf } from '../components/PlacementScene.jsx';
import { OCCASIONS, setGiftIntent } from '../gifts.js';
import { money, inSeason } from '../utils.js';
import AskPlantButton from '../components/AskPlant.jsx';

const SPINY = new Set(['Cactus', 'Agave', 'Euphorbia milii (blanche)']);
const tr = (pair) => (isAr() ? pair[1] : pair[0]);

/** Une idée cadeau : la plante, pourquoi, et le prix avec le pot conseillé. */
function GiftCard({ pick, data, top, onOffer, occasion }) {
  const { plant, reason, available, combo, pot } = pick;
  const place = PLACEMENTS[placementOf(plant).key];
  const toxic = plant.toxicity_level === 'toxique';
  return (
    <article className={`gift-card ${top ? 'top' : ''} ${available ? '' : 'unavailable'}`}>
      {top && <span className="gift-ribbon">{t('⭐ Notre recommandation')}</span>}
      <div className="gift-visual">
        {available ? <CompositionImage combo={combo} plant={plant} pot={pot} height={top ? 210 : 150} /> : <PlantPhoto plant={plant} className="gift-photo" />}
      </div>
      <div className="gift-body">
        <h3>{pname(plant)}</h3>
        <div className="gift-why">
          <strong>{t('💡 Pourquoi ce cadeau ?')}</strong>
          <p>{reason}</p>
        </div>
        <div className="badges">
          {plant.difficulty === 1 && <span className="badge ok">{t('🌱 Très facile')}</span>}
          {plant.toxicity_level === 'aucune' && !SPINY.has(plant.name) && <span className="badge ok">{t('🐾 Sans danger')}</span>}
          {toxic && <span className="badge danger">{t('⚠️ Toxique pour enfants et animaux')}</span>}
          {inSeason(plant) && <span className="badge warn">{t('🌸 De saison')}</span>}
          <span className="badge">{place.icon} {t(place.short)}</span>
        </div>
        {available ? (
          <>
            <p className="gift-price">
              <strong>{money(combo.price, data.currency)}</strong>{' '}
              <span className="muted small">{t('avec le pot « {pot} »', { pot: pot.name })}</span>
            </p>
            <div className="row-btns">
              <button className="btn primary" onClick={() => onOffer(pick)}>{t('🎁 Offrir cette plante')}</button>
              <Link className="btn ghost" to={`/composer?plant=${plant.id}&pot=${pot.id}`}>{t('Changer le pot')}</Link>
            </div>
          </>
        ) : (
          <>
            <p className="muted small">{t('Pas en boutique en ce moment : demande-la, on peut te la trouver.')}</p>
            <div className="row-btns">
              <AskPlantButton plant={plant} occasion={occasion.key} occasionLabel={isAr() ? occasion.ar : occasion.label} source="cadeaux" />
              <Link className="btn ghost" to={`/dictionnaire/${plant.id}`}>{t('Voir la fiche')}</Link>
            </div>
          </>
        )}
      </div>
    </article>
  );
}

export default function Gifts() {
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState(null);
  const [dict, setDict] = useState([]);
  const [error, setError] = useState('');
  const [safe, setSafe] = useState(false);
  const [easy, setEasy] = useState(false);
  const [indoor, setIndoor] = useState(false);
  const [budget, setBudget] = useState(0);
  const [msgIdx, setMsgIdx] = useState(0);
  const cart = useCart();

  useEffect(() => {
    api.catalog().then(setData).catch((e) => setError(e.message));
    api.dictionary().then(setDict).catch(() => {});
  }, []);

  const occasion = OCCASIONS.find((o) => o.key === params.get('occasion')) || null;
  useEffect(() => setMsgIdx(0), [occasion?.key]);
  const safeOn = safe || occasion?.safe;

  const picks = useMemo(() => {
    if (!occasion || !data) return [];
    const list = occasion.picks
      .map(([name, fr, ar], order) => {
        const shop = data.plants.find((p) => p.name === name);
        const plant = shop || dict.find((p) => p.name === name);
        if (!plant) return null;
        const best = shop && data.advice?.[shop.id]?.[0];
        const pot = best && data.pots.find((p) => p.id === best.pot_id);
        const combo = pot && data.combos.find((c) => c.plant_id === shop.id && c.pot_id === pot.id);
        const available = !!(shop && shop.stock_qty > 0 && combo);
        return { plant, reason: isAr() ? ar : fr, available, combo, pot, order };
      })
      .filter(Boolean)
      .filter(({ plant }) => !safeOn || (plant.toxicity_level === 'aucune' && !SPINY.has(plant.name)))
      .filter(({ plant }) => !easy || plant.difficulty === 1)
      .filter(({ plant }) => !indoor || !placementOf(plant).key.startsWith('exterieur'))
      .filter((p) => !budget || (p.available && p.combo.price <= budget));
    return list.sort((a, b) => (b.available - a.available) || a.order - b.order);
  }, [occasion, data, dict, safeOn, easy, indoor, budget]);

  if (error) return <div className="notice danger">{error}</div>;
  if (!data) return <div className="loading">{t('Chargement…')}</div>;

  const message = occasion ? tr(occasion.messages[msgIdx] || occasion.messages[0]) : '';
  const offer = (pick) => {
    cart.add({ plant_id: pick.plant.id, pot_id: pick.pot.id });
    setGiftIntent(message);
    openCart();
  };

  const chooseOccasion = (key) => {
    setParams(key ? { occasion: key } : {});
    setTimeout(() => document.getElementById('gift-results')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };

  return (
    <div className="gifts">
      <section className="hero gift-hero">
        <h1>{t('🎁 Idées cadeaux')}</h1>
        <p>{t('Choisis l’occasion : on te dit quelle plante offrir, et pourquoi elle a du sens. Emballage cadeau et petite carte inclus sur demande.')}</p>
      </section>

      <h2 className="section-title">{t('1. C’est pour quelle occasion ?')}</h2>
      <div className="occasion-grid">
        {OCCASIONS.map((o) => (
          <button key={o.key} className={`occasion ${occasion?.key === o.key ? 'selected' : ''}`} onClick={() => chooseOccasion(o.key)}>
            <span className="occasion-icon">{o.icon}</span>
            <span>{isAr() ? o.ar : t(o.label)}</span>
          </button>
        ))}
      </div>

      {occasion && (
        <div id="gift-results">
          <h2 className="section-title">{t('2. Pour qui ?')}</h2>
          <div className="gift-filters">
            <label className={`chip-toggle ${safeOn ? 'on' : ''}`}>
              <input type="checkbox" checked={!!safeOn} disabled={occasion.safe} onChange={(e) => setSafe(e.target.checked)} />
              {t('🐾 Enfants ou animaux à la maison')}
            </label>
            <label className={`chip-toggle ${easy ? 'on' : ''}`}>
              <input type="checkbox" checked={easy} onChange={(e) => setEasy(e.target.checked)} />
              {t('🌱 Pas la main verte')}
            </label>
            <label className={`chip-toggle ${indoor ? 'on' : ''}`}>
              <input type="checkbox" checked={indoor} onChange={(e) => setIndoor(e.target.checked)} />
              {t('🏢 Pas de balcon')}
            </label>
            <label className="chip-select">
              {t('Budget')}
              <select value={budget} onChange={(e) => setBudget(Number(e.target.value))}>
                <option value={0}>{t('Tous les prix')}</option>
                {[25, 35, 50, 80].map((b) => <option key={b} value={b}>{t('Jusqu’à {prix}', { prix: money(b, data.currency) })}</option>)}
              </select>
            </label>
          </div>

          <div className="gift-intro">
            <span className="occasion-icon big">{occasion.icon}</span>
            <div>
              <h2>{isAr() ? occasion.ar : t(occasion.label)}</h2>
              <p>{tr(occasion.intro)}</p>
              {occasion.tip && <p className="gift-tip">ℹ️ {tr(occasion.tip)}</p>}
            </div>
          </div>

          <section className="gift-messages">
            <h3>{t('💌 Un message pour la carte')}</h3>
            <p className="muted small">{t('Choisis-en un : il sera écrit sur la carte (tu peux le modifier dans le panier). Emballage cadeau : +{prix}.', { prix: money(data.gift_price, data.currency) })}</p>
            <div className="msg-list">
              {occasion.messages.map((m, i) => (
                <button key={i} className={`msg ${i === msgIdx ? 'selected' : ''}`} onClick={() => setMsgIdx(i)}>
                  {i === msgIdx ? '✓ ' : ''}« {tr(m)} »
                </button>
              ))}
            </div>
          </section>

          {picks.length === 0 ? (
            <p className="notice">{t('Aucune plante ne correspond à tous ces critères. Enlève un filtre ou écris-nous : on te conseille avec plaisir.')}</p>
          ) : (
            <div className="gift-grid">
              {picks.map((p, i) => (
                <GiftCard key={p.plant.id} pick={p} data={data} top={i === 0 && p.available} onOffer={offer} occasion={occasion} />
              ))}
            </div>
          )}

        </div>
      )}

    </div>
  );
}
