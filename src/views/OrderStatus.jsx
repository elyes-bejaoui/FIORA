'use client';
import { useEffect, useState } from 'react';
import { t, pname } from '../i18n.js';
import { Link, useSearchParams } from '../router.jsx';
import { useParams } from 'next/navigation';
import { api } from '../api.js';
import { money, fmtDay, PAYMENT_STATUS, PAYMENT_LABELS } from '../utils.js';

const STEPS = ['nouvelle', 'confirmée', 'en_preparation', 'prete', 'livrée'];

/** Suivi d'une commande par le client (lien reçu après la commande ou le paiement). */
export default function OrderStatus() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const k = params.get('k') || '';
  const [o, setO] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.orderStatus(id, k).then(setO).catch((e) => setError(e.message));
  }, [id, k]);

  if (error) return <div className="notice danger">{error}</div>;
  if (!o) return <div className="loading">{t("Chargement de ta commande…")}</div>;
  const pay = PAYMENT_STATUS[o.payment_status];
  const step = o.status === 'annulée' ? -1 : STEPS.indexOf(o.status);
  const d17 = o.payment_methods?.find((m) => m.id === 'd17');

  return (
    <div className="order-page">
      <div className="preview-card">
        <h1>{t('Commande n°{id}', { id: o.id })}</h1>
        {o.payment_method !== 'livraison' && o.payment_status === 'paye' && <div className="notice ok">{t("✅ Paiement reçu, merci ! Nous préparons ta commande.")}</div>}
        {o.payment_status === 'echec' && <div className="notice danger">{t("Le paiement n’a pas abouti. Contacte-nous ou repasse la commande avec le paiement en main propre.")}</div>}
        {o.payment_method === 'd17' && o.payment_status === 'a_payer' && d17?.info && <div className="notice">{d17.info}</div>}

        {o.status === 'annulée' ? (
          <div className="notice">{t("Cette commande a été annulée.")}</div>
        ) : (
          <ol className="steps">
            {['Reçue', 'Confirmée', 'En préparation', 'Prête', 'Remise'].map((label, i) => (
              <li key={label} className={i <= step ? 'done' : ''}>{t(label)}</li>
            ))}
          </ol>
        )}

        <ul className="cart-lines simple">
          {o.items.map((l, i) => (
            <li key={i}>
              <span className="grow">{l.qty} × {l.plant}{l.type === 'pack' ? '' : ` + ${l.pot}`}</span>
              <strong>{money(l.price * l.qty)}</strong>
            </li>
          ))}
          {o.gift_wrap ? (
            <li><span className="grow">{t('Emballage cadeau')}{o.gift_message ? ` — « ${o.gift_message} »` : ''}</span></li>
          ) : null}
          {o.delivery_date && <li><span className="grow">{t('Livraison souhaitée')}</span><strong>{fmtDay(o.delivery_date)}</strong></li>}
        </ul>
        <div className="cart-total"><span>{t('Total')}</span><strong>{money(o.total)}</strong></div>
        <p className="small">
          {t('Paiement')} : {PAYMENT_LABELS[o.payment_method]} · <span className={`badge ${pay?.cls}`}>{pay?.label}</span>
        </p>
        <Link to="/boutique" className="btn block">{t("Retour à la boutique")}</Link>
      </div>
    </div>
  );
}
