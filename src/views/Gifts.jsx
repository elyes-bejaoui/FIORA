'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Link, useSearchParams } from '../router.jsx';
import { api } from '../api.js';
import { isAr, t, pname } from '../i18n.js';
import { CompositionImage, PlantPhoto } from '../components/PotPreview.jsx';
import { useCart, openCart } from '../components/Cart.jsx';
import { PLACEMENTS, placementOf } from '../components/PlacementScene.jsx';
import { OCCASIONS, setGiftIntent, readGiftIntent } from '../gifts.js';
import { money, inSeason, tunisDay, fmtDay } from '../utils.js';
import AskPlantButton from '../components/AskPlant.jsx';
import Icon from '../components/icons.jsx';
import OccasionArt, { occasionColors } from '../components/OccasionArt.jsx';
import { PackCollage } from './ShareView.jsx';

const SPINY = new Set(['Cactus', 'Agave', 'Euphorbia milii (blanche)']);
const tr = (pair) => (isAr() ? pair[1] : pair[0]);
const MAX_MESSAGE = 300; // même limite que le serveur
const EMOJIS = ['❤️', '🥰', '😘', '😊', '🎉', '🎂', '🎁', '🥳', '🌹', '🌸', '🌿', '🌻', '💐', '✨', '⭐', '🌙', '💍', '👶', '🎓', '🏡', '🙏', '💪', '🍀', '🕊️'];
const EXAMPLES = new Set(OCCASIONS.flatMap((o) => o.messages.flat()));

/** Titre d'une étape : le numéro suit l'ordre réel du choix. */
const Step = ({ n, children }) => (
  <h2 className="gift-step"><span>{n}</span>{children}</h2>
);

/** Une idée cadeau : la plante, pourquoi, et le prix avec le pot conseillé. */
function GiftCard({ pick, data, top, onOffer, occasion }) {
  const { plant, reason, available, combo, pot } = pick;
  const place = PLACEMENTS[placementOf(plant).key];
  const toxic = plant.toxicity_level === 'toxique';
  return (
    <article className={`gift-card ${top ? 'top' : ''} ${available ? '' : 'unavailable'}`}>
      {top && available && <span className="gift-ribbon">{t('⭐ Notre recommandation')}</span>}
      <div className="gift-visual">
        {available ? <CompositionImage combo={combo} plant={plant} pot={pot} height={top ? 400 : 190} /> : <PlantPhoto plant={plant} className="gift-photo" />}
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
          <span className="badge">{t(place.short)}</span>
        </div>
        {available ? (
          <>
            <p className="gift-price">
              <strong>{money(combo.price, data.currency)}</strong>{' '}
              <span className="muted small">{t('avec le pot « {pot} »', { pot: pot.name })}</span>
            </p>
            <div className="row-btns">
              <button className={top ? 'btn primary big' : 'btn primary'} onClick={() => onOffer(pick)}>{t('🎁 Offrir cette plante')}</button>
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
  const [card, setCard] = useState({ message: '', date: '' });
  const messageRef = useRef(null);
  const cart = useCart();

  useEffect(() => {
    api.catalog().then(setData).catch((e) => setError(e.message));
    api.dictionary().then(setDict).catch(() => {});
    const saved = readGiftIntent();
    if (saved) setCard(saved);
  }, []);

  const occasion = OCCASIONS.find((o) => o.key === params.get('occasion')) || null;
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

  const { message, date } = card;
  // Gardé à chaque frappe : le message reste si le client change de page ou de pot
  const editCard = (patch) => {
    const next = { ...card, ...patch };
    setCard(next);
    setGiftIntent(next.message, next.date);
  };
  /** Met l'emoji à l'endroit du curseur, puis replace le curseur juste après. */
  const addEmoji = (emoji) => {
    const { selectionStart: from, selectionEnd: to } = messageRef.current;
    const next = message.slice(0, from) + emoji + message.slice(to);
    if (next.length > MAX_MESSAGE) return;
    flushSync(() => editCard({ message: next }));
    messageRef.current.setSelectionRange(from + emoji.length, from + emoji.length);
  };
  const pickExample = (text) => {
    if (message.trim() && !EXAMPLES.has(message) && !confirm(t('Remplacer le message que tu as écrit ?'))) return;
    editCard({ message: text });
  };
  const offer = (pick) => {
    cart.add({ plant_id: pick.plant.id, pot_id: pick.pot.id });
    setGiftIntent(message, date);
    openCart();
  };

  const chooseOccasion = (key) => {
    if (key !== occasion?.key && EXAMPLES.has(message)) editCard({ message: '' }); // un exemple d'une autre occasion
    setParams(key ? { occasion: key } : {});
    setTimeout(() => document.getElementById('gift-results')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };

  const top = picks[0];
  const others = picks.slice(1);
  const giftPrice = money(data.gift_price, data.currency).replace(' ', '\u00a0');

  return (
    <div className="gifts" style={occasion ? occasionColors(occasion.key) : undefined}>
      <section className="gift-hero">
        <div className="gift-hero-text">
          <h1>{t('Offre une plante, pas un bouquet qui fane')}</h1>
          <p>{t('Choisis l’occasion : on te dit quelle plante offrir, et pourquoi elle a du sens.')}</p>
          <p className="gift-hero-note"><Icon name="gift" size={26} /> <span>{t('Emballage cadeau et carte imprimée avec ton message : +{prix}', { prix: giftPrice })}</span></p>
        </div>
        <div className="gift-hero-photo">
          <img src="/images/cadeau.jpg" alt={t('Un jasmin dans un pot bleu et blanc de Nabeul')} />
          <svg className="gift-bow" viewBox="0 0 120 90" aria-hidden="true">
            <path d="M58 46 34 88l14-5 6 7 10-40zM62 46l24 42-14-5-6 7-10-40z" className="dark" />
            <path d="M60 42C40 10 8 6 8 30s30 24 52 14ZM60 42C80 10 112 6 112 30S82 54 60 44Z" />
            <path d="M54 40C42 24 22 20 20 30s18 14 34 12ZM66 40c12-16 32-20 34-10s-18 14-34 12Z" className="dark" />
            <rect x="49" y="32" width="22" height="22" rx="6" />
          </svg>
          <p className="gift-tag">{t('Pour toi, avec tout mon cœur')}</p>
        </div>
      </section>

      <section>
        <Step n={1}>{t('C’est pour quelle occasion ?')}</Step>
        <div className="occasion-grid">
          {OCCASIONS.map((o) => {
            const on = occasion?.key === o.key;
            return (
              <button key={o.key} className={on ? 'occasion selected' : 'occasion'} style={occasionColors(o.key)} aria-pressed={on} onClick={() => chooseOccasion(o.key)}>
                <span className="occasion-art"><OccasionArt name={o.key} /></span>
                <span className="occasion-name">{isAr() ? o.ar : t(o.label)}</span>
              </button>
            );
          })}
        </div>
      </section>

      {occasion ? (
        <div id="gift-results">
          <section>
            <Step n={2}>{t('La plante qu’on te conseille')}</Step>
            <div className="gift-intro">
              <OccasionArt name={occasion.key} size={72} />
              <div>
                <h3>{isAr() ? occasion.ar : t(occasion.label)}</h3>
                <p>{tr(occasion.intro)}</p>
                {occasion.tip && <p className="gift-tip">{tr(occasion.tip)}</p>}
              </div>
            </div>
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
            {top ? (
              <GiftCard pick={top} data={data} top onOffer={offer} occasion={occasion} />
            ) : (
              <p className="notice">{t('Aucune plante ne correspond à tous ces critères. Enlève un filtre ou écris-nous : on te conseille avec plaisir.')}</p>
            )}
          </section>

          <section>
            <Step n={3}>{t('L’emballage et ton message')}</Step>
            <div className="gift-wrap">
              <div className="gift-messages">
                <label className="gift-field">
                  <span>{t('Écris ton message')}</span>
                  <textarea ref={messageRef} rows={4} maxLength={MAX_MESSAGE} dir="auto" value={message} placeholder={t('Ex. Joyeux anniversaire Sarra ! Je pense à toi. Ahmed')} onChange={(e) => editCard({ message: e.target.value })} />
                  <small className="muted">{t('On l’imprime sur une carte. N’oublie pas de signer. Emballage et carte : +{prix}.', { prix: giftPrice })} {message.length}/{MAX_MESSAGE}</small>
                </label>
                <div className="emoji-row" role="group" aria-label={t('Ajouter un emoji')}>
                  {EMOJIS.map((e) => <button key={e} type="button" onClick={() => addEmoji(e)}>{e}</button>)}
                </div>
                <p>{t('Pas d’inspiration ? Prends un exemple, puis change-le comme tu veux :')}</p>
                <div className="msg-list">
                  {occasion.messages.map((m, i) => (
                    <button key={i} type="button" aria-pressed={message === tr(m)} className={message === tr(m) ? 'msg selected' : 'msg'} onClick={() => pickExample(tr(m))}>{tr(m)}</button>
                  ))}
                </div>
                <label className="gift-field">
                  <span>{t('Date de livraison souhaitée')}</span>
                  <input type="date" min={tunisDay(1)} max={tunisDay(365)} value={date} onChange={(e) => editCard({ date: e.target.value })} />
                  <small className="muted">{date ? `${fmtDay(date)}. ` : ''}{t('Nous te contactons pour confirmer le jour et le lieu.')}</small>
                </label>
                {top?.available && (
                  <button className="btn primary big" onClick={() => offer(top)}>{t('Offrir {plante} avec cette carte', { plante: pname(top.plant) })}</button>
                )}
              </div>
              <div className="gift-letter" aria-hidden="true"><p dir="auto" className={`${message ? '' : 'empty'}${message.length > 140 ? ' long' : ''}`}>{message || t('Ton message apparaîtra ici')}</p></div>
            </div>
          </section>

          {others.length > 0 && (
            <section>
              <h2>{t('D’autres idées pour cette occasion')}</h2>
              <div className="gift-grid">
                {others.map((p) => <GiftCard key={p.plant.id} pick={p} data={data} onOffer={offer} occasion={occasion} />)}
              </div>
            </section>
          )}
        </div>
      ) : (
        data.packs?.length > 0 && (
          <section>
            <h2>{t('Déjà prêts à offrir')}</h2>
            <div className="gift-grid">
              {data.packs.slice(0, 3).map((pk) => (
                <Link key={pk.id} to={`/pack/${pk.id}`} className="gift-card gift-pack">
                  <div className="gift-visual">
                    {pk.image_url ? <img src={pk.image_url} alt="" className="compo-photo" style={{ height: 220 }} /> : <PackCollage pack={pk} data={data} height={220} />}
                  </div>
                  <div className="gift-body">
                    <h3>{t(pk.name)}</h3>
                    <p className="muted small">{pk.items.map((it) => it.plant_name).join(', ')}</p>
                    <p className="gift-price"><strong>{money(pk.price, data.currency)}</strong></p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )
      )}
    </div>
  );
}
