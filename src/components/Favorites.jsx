// =====================================================================
// Favoris du client : gardés dans le navigateur (pas besoin de compte).
// =====================================================================
import { useEffect, useState } from 'react';
import { t } from '../i18n.js';

const KEY = 'fiora-favorites';
const read = () => {
  try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; }
};

export function useFavorites() {
  const [ids, setIds] = useState(read);
  useEffect(() => {
    const sync = () => setIds(read());
    window.addEventListener('fiora-fav', sync);
    window.addEventListener('storage', sync);
    return () => { window.removeEventListener('fiora-fav', sync); window.removeEventListener('storage', sync); };
  }, []);
  const toggle = (id) => {
    const next = read().includes(id) ? read().filter((x) => x !== id) : [...read(), id];
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
    window.dispatchEvent(new Event('fiora-fav'));
  };
  return { ids, has: (id) => ids.includes(id), toggle };
}

export function HeartIcon({ on, size = 20 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill={on ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2Z" />
    </svg>
  );
}

// Bouton cœur (à placer sur une photo ou à côté du nom)
export function FavButton({ plantId, className = 'bk-fav' }) {
  const fav = useFavorites();
  const on = fav.has(plantId);
  return (
    <button
      type="button"
      className={on ? `${className} on` : className}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); fav.toggle(plantId); }}
      aria-label={t(on ? 'Retirer des favoris' : 'Ajouter aux favoris')}
      title={t(on ? 'Retirer des favoris' : 'Ajouter aux favoris')}
    >
      <HeartIcon on={on} />
    </button>
  );
}
