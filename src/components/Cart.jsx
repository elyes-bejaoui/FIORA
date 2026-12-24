import Icon from './icons.jsx';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { t, pname } from '../i18n.js';
import { Link } from '../router.jsx';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import Modal from './Modal.jsx';
import { CompositionImage } from './PotPreview.jsx';
import { money, tunisDay, fmtDay } from '../utils.js';
import { readGiftIntent, setGiftIntent, clearGiftIntent } from '../gifts.js';

const CART_KEY = 'fiora-cart';
const read = () => {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY)) || [];
  } catch {
    return [];
  }
};
const same = (a, b) => (a.pack_id ? a.pack_id === b.pack_id : !b.pack_id && a.plant_id === b.plant_id && a.pot_id === b.pot_id);

// Panier unique pour toute l'app (enregistré dans le navigateur).
let cartState = read();
const subs = new Set();
function setCartState(next) {
  cartState = typeof next === 'function' ? next(cartState) : next;
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(cartState));
  } catch {}
  subs.forEach((f) => f(cartState));
}

const MAX_QTY = 20; // même limite que le serveur (priceOrder)
/** Retire du panier ce qui n'est plus vendu. */
const dropGone = (data) => setCartState((c) => c.filter((x) => (x.pack_id ? data.packs.some((p) => p.id === x.pack_id) : data.combos.some((k) => k.plant_id === x.plant_id && k.pot_id === x.pot_id))));

/** Ouvre le panier (bouton en haut de l'écran). */
export const openCart = () => window.dispatchEvent(new Event('fiora-open-cart'));

export function useCart() {
  const [cart, setCart] = useState(cartState);
  useEffect(() => {
    subs.add(setCart);
    setCart(cartState);
    return () => subs.delete(setCart);
  }, []);
  const add = (item) =>
    setCartState((c) => {
      const i = c.findIndex((x) => same(x, item));
      if (i >= 0) return c.map((x, j) => (j === i ? { ...x, qty: Math.min(MAX_QTY, x.qty + 1) } : x));
      return [...c, { ...item, qty: 1 }];
    });
  const setQty = (i, qty) => setCartState((c) => (qty <= 0 ? c.filter((_, j) => j !== i) : c.map((x, j) => (j === i ? { ...x, qty } : x))));
  return { cart, add, setQty, clear: () => setCartState([]), count: cart.reduce((s, x) => s + x.qty, 0) };
}

/** Bouton panier dans la barre du haut + fenêtre du panier. */
export function CartButton() {
  const cart = useCart();
  const [open, setOpen] = useState(false);
  const [data, setData] = useState(null);
  const [bump, setBump] = useState(false);
  useEffect(() => {
    const on = () => setOpen(true);
    window.addEventListener('fiora-open-cart', on);
    return () => window.removeEventListener('fiora-open-cart', on);
  }, []);
  useEffect(() => {
    if (!cart.count) return;
    setBump(true);
    const tm = setTimeout(() => setBump(false), 450);
    return () => clearTimeout(tm);
  }, [cart.count]);
  useEffect(() => {
    if (!open) return;
    // Relu à chaque ouverture : prix et stock à jour
    api.catalog().then((d) => { dropGone(d); setData(d); }).catch(() => {
      if (data) return;
      setOpen(false);
      alert(t('Impossible de charger le catalogue'));
    });
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <button type="button" className={`hdr-icon cart-top ${bump ? 'bump' : ''}`} onClick={() => setOpen(true)} aria-label={t('Panier')}>
        <span className="cart-bag">
          <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 8h14l-1.2 12.1a1 1 0 0 1-1 .9H7.2a1 1 0 0 1-1-.9L5 8Z" /><path d="M9 10V7a3 3 0 0 1 6 0v3" />
          </svg>
          <span className={cart.count > 0 ? 'count' : 'count zero'}>{cart.count}</span>
        </span>
        <span className="hdr-label">{t('Panier')}</span>
      </button>
      {open && data && createPortal(<CartModal data={data} {...cart} onClose={() => setOpen(false)} />, document.body)}
    </>
  );
}

export function CartModal({ data, cart, setQty, clear, onClose }) {
  const { user } = useAuth();
  const methods = data.payment_methods || [{ id: 'livraison', label: 'Paiement en main propre (à la remise)' }];
  const gift = readGiftIntent(); // message choisi dans la page « Idées cadeaux »
  const [form, setForm] = useState({
    customer_name: user?.name || '',
    phone: user?.phone || '',
    email: user?.email || '',
    city: user?.city || '',
    note: '',
    gift_wrap: !!gift,
    gift_message: gift?.message || '',
    delivery_date: gift?.date || '',
    payment_method: methods[0].id,
  });
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(null);
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  // Cadeau : gardé si le client ferme le panier ou part se connecter
  const setGift = (patch) => {
    const next = { ...form, ...patch };
    setForm(next);
    if (next.gift_wrap) setGiftIntent(next.gift_message, next.delivery_date);
    else clearGiftIntent();
  };

  const lines = cart
    .map((x, i) => {
      const item = { ...x, i }; // i = place dans le panier
      if (item.pack_id) {
        const pk = data.packs?.find((p) => p.id === item.pack_id);
        return pk ? { ...item, pack: pk, price: pk.price } : null;
      }
      const p = data.plants.find((x) => x.id === item.plant_id);
      const po = data.pots.find((x) => x.id === item.pot_id);
      const c = data.combos.find((x) => x.plant_id === item.plant_id && x.pot_id === item.pot_id);
      return p && po && c ? { ...item, plant: p, pot: po, combo: c, price: c.price } : null;
    })
    .filter(Boolean);
  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const total = subtotal + (form.gift_wrap ? data.gift_price : 0);
  const method = methods.find((m) => m.id === form.payment_method);

  const whatsappLink = (order) => {
    if (!data.whatsapp || data.whatsapp.includes('X')) return null;
    const text =
      `Bonjour FIORA 🌿, je souhaite commander (demande n°${order.id}) :\n` +
      order.items.map((l) => `• ${l.qty} × ${l.plant}${l.type === 'pack' ? '' : ` + ${l.pot}`} — ${l.price} ${data.currency}`).join('\n') +
      (form.gift_wrap ? `\n🎁 Emballage cadeau${form.gift_message ? ` : « ${form.gift_message} »` : ''}` : '') +
      (form.delivery_date ? `\n📅 Livraison souhaitée : ${fmtDay(form.delivery_date, 'fr-FR')}` : '') +
      `\nTotal : ${order.total} ${data.currency}\nNom : ${form.customer_name}${form.city ? `\nVille : ${form.city}` : ''}`;
    return `https://wa.me/${data.whatsapp}?text=${encodeURIComponent(text)}`;
  };

  const submit = async (e) => {
    e.preventDefault();
    setSending(true);
    setError('');
    try {
      const items = lines.map((l) => (l.pack_id ? { pack_id: l.pack_id, qty: l.qty } : { plant_id: l.plant_id, pot_id: l.pot_id, qty: l.qty }));
      const order = await api.order({ ...form, items });
      clear();
      clearGiftIntent();
      if (order.pay_url) {
        window.location.href = order.pay_url; // page de paiement Flouci / Konnect
        return;
      }
      setDone(order);
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  if (done) {
    const wa = whatsappLink(done);
    return (
      <Modal title={t("Merci ! 🌿")} onClose={onClose}>
        <p>{t('Ta demande n°{id} ({total}) est bien enregistrée. Nous te contactons rapidement pour convenir du jour et du lieu de remise.', { id: done.id, total: money(done.total, data.currency) })}</p>
        {form.delivery_date && <p className="notice ok">{t('Livraison souhaitée')} : <strong>{fmtDay(form.delivery_date)}</strong></p>}
        {done.payment_info && <p className="notice">{done.payment_info}</p>}
        <Link className="btn block" to={`/commande/${done.id}?k=${done.key}`} onClick={onClose}>{t("Suivre ma commande")}</Link>
        {wa && (
          <a className="btn whatsapp block" href={wa} target="_blank" rel="noreferrer">
            {t("Envoyer aussi sur WhatsApp")}
          </a>
        )}
      </Modal>
    );
  }

  return (
    <Modal title={t("Mon panier")} onClose={onClose}>
      {lines.length === 0 ? (
        <p className="muted">{t("Ton panier est vide.")}</p>
      ) : (
        <>
          <ul className="cart-lines">
            {lines.map((l) => (
              <li key={l.pack_id ? `pk${l.pack_id}` : `${l.plant_id}-${l.pot_id}`}>
                {l.pack ? (
                  l.pack.image_url ? <img src={l.pack.image_url} alt="" className="compo-photo" style={{ height: 64, width: 64 }} /> : <span className="pack-icon"><Icon name="gift" size={34} /></span>
                ) : (
                  <CompositionImage combo={l.combo} plant={l.plant} pot={l.pot} height={64} />
                )}
                <div className="grow">
                  <strong>{l.pack ? t(l.pack.name) : pname(l.plant)}</strong>
                  <div className="muted small">{l.pack ? l.pack.items.map((x) => x.plant_name).join(' · ') : l.pot.name}</div>
                  <div className="price small">{money(l.price, data.currency)}</div>
                </div>
                <div className="qty">
                  <button onClick={() => setQty(l.i, l.qty - 1)} aria-label={t("Moins")}>−</button>
                  <span>{l.qty}</span>
                  <button disabled={l.qty >= MAX_QTY} onClick={() => setQty(l.i, l.qty + 1)} aria-label={t("Plus")}>+</button>
                </div>
              </li>
            ))}
          </ul>

          <form onSubmit={submit} className="form">
            <div className="gift-box">
              <label className="toggle">
                <input type="checkbox" checked={form.gift_wrap} onChange={(e) => setGift({ gift_wrap: e.target.checked })} /> {t('🎁 Emballage cadeau + petite carte (+{prix})', { prix: money(data.gift_price, data.currency) })}
              </label>
              {form.gift_wrap && (
                <>
                <textarea rows={3} maxLength={300} dir="auto" aria-label={t('Écris ton message')} placeholder={t("Message sur la carte (ex. Joyeux anniversaire Sarra !)")} value={form.gift_message} onChange={(e) => setGift({ gift_message: e.target.value })} />
                <Link className="small" to="/cadeaux" onClick={onClose}>{t('Besoin d’idées ? Voir des exemples de messages')}</Link>
                </>
              )}
            </div>

            <div className="cart-total">
              <span>{t('Total')}</span>
              <strong>{money(total, data.currency)}</strong>
            </div>

            {!user && (
              <p className="notice small">
                <Link to="/compte?next=panier" onClick={onClose}>{t('Connecte-toi')}</Link> {t('(Google ou email) pour suivre ta commande, ou commande directement :')}
              </p>
            )}
            <label>{t('Nom *')}<input required value={form.customer_name} onChange={set('customer_name')} /></label>
            <label>{t('Téléphone *')}<input required type="tel" inputMode="tel" value={form.phone} onChange={set('phone')} /></label>
            <label>
              {t('Email (pour être prévenu quand ta commande est prête)')}
              <input type="email" value={form.email} onChange={set('email')} autoComplete="email" placeholder="exemple@gmail.com" />
            </label>
            <label>{t('Ville / quartier')}<input placeholder={t('La Marsa, Carthage, Ariana…')} value={form.city} onChange={set('city')} /></label>
            <label>{t('Date de livraison souhaitée (facultatif)')}<input type="date" min={tunisDay(1)} max={tunisDay(365)} value={form.delivery_date} onChange={(e) => setGift({ delivery_date: e.target.value })} /></label>
            <label>{t('Message pour FIORA')}<textarea rows={2} placeholder={t('Heure, adresse, précisions…')} value={form.note} onChange={set('note')} /></label>

            <fieldset className="pay-methods">
              <legend>{t('Paiement')}</legend>
              {methods.map((m) => (
                <label key={m.id} className={`pay-option ${form.payment_method === m.id ? 'active' : ''}`}>
                  <input type="radio" name="pay" value={m.id} checked={form.payment_method === m.id} onChange={set('payment_method')} />
                  <span>{t(m.label)}</span>
                </label>
              ))}
              {method?.info && <p className="muted small">{method.id === 'd17' ? t('Envoie le montant par D17 au numéro indiqué, avec ton numéro de commande. Nous confirmons dès réception.') + ' ' + (method.info.match(/\d[\d ]{6,}/)?.[0] || '') : method.info}</p>}
              {method?.online && <p className="muted small">{t("Tu seras redirigé vers la page de paiement sécurisée, puis ramené ici.")}</p>}
            </fieldset>

            {error && <div className="notice danger">{error}</div>}
            <button className="btn primary block" disabled={sending}>
              {sending ? t('Envoi…') : method?.online ? t('Payer {total}', { total: money(total, data.currency) }) : t('Envoyer ma commande')}
            </button>
          </form>
        </>
      )}
    </Modal>
  );
}
