import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { t } from '../i18n.js';
import { FACEBOOK_URL } from '../pages/Home.jsx';

let infoPromise = null;
const loadInfo = () => (infoPromise ??= api.businessInfo().catch(() => ({})));

/** Identifiant anonyme du visiteur (pour compter une demande une seule fois). */
export function visitorId() {
  try {
    let v = localStorage.getItem('fiora-visitor');
    if (!v) {
      v = Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem('fiora-visitor', v);
    }
    return v;
  } catch {
    return '';
  }
}

/**
 * Bouton « La demander à FIORA » pour une plante pas encore en boutique :
 * la demande est comptée dans l'admin (Coûts → Demandes), puis WhatsApp ou Facebook s'ouvre.
 */
export default function AskPlantButton({ plant, occasion, occasionLabel, source, className = 'btn' }) {
  const [info, setInfo] = useState(null);
  const [sent, setSent] = useState(false);
  useEffect(() => {
    loadInfo().then(setInfo);
  }, []);

  const wa = info?.whatsapp && !info.whatsapp.includes('X') ? info.whatsapp : null;
  const text = occasionLabel
    ? t('Bonjour FIORA 🌿, je cherche « {plante} » pour un cadeau ({occasion}). Vous pouvez en trouver ?', { plante: plant.name, occasion: occasionLabel })
    : t('Bonjour FIORA 🌿, je suis intéressé(e) par « {plante} ». Vous pouvez en trouver ?', { plante: plant.name });
  const href = wa ? `https://wa.me/${wa}?text=${encodeURIComponent(text)}` : info?.facebook_url || FACEBOOK_URL;

  return (
    <a
      className={className}
      href={href}
      target="_blank"
      rel="noreferrer"
      onClick={() => {
        setSent(true);
        api.requestPlant({ plant_id: plant.id, occasion, source, visitor: visitorId() }).catch(() => {});
      }}
    >
      {sent ? t('✓ Demande envoyée') : t('💬 La demander à FIORA')}
    </a>
  );
}
