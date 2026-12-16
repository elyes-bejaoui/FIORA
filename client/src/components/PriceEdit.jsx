// =====================================================================
// Prix affiché dans la boutique. Pour l'admin : clic sur ✎ → champ → Entrée pour enregistrer.
// Le nouveau prix est enregistré pour cette plante dans ce pot (même chose que la page Coûts).
// =====================================================================
import { useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { money } from '../utils.js';

export default function PriceEdit({ combo, cur, onSaved, className = '' }) {
  const { isAdmin } = useAuth() || {};
  const [edit, setEdit] = useState(false);
  const [val, setVal] = useState(combo.price);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  if (!isAdmin) return <span className={className}>{money(combo.price, cur)}</span>;

  const open = (e) => { e.preventDefault(); e.stopPropagation(); setVal(combo.price); setErr(''); setEdit(true); };
  const cancel = () => { setEdit(false); setErr(''); };
  const save = async () => {
    const price = Number(String(val).replace(',', '.'));
    if (!(price > 0)) return setErr('Prix invalide');
    if (price === combo.price) return cancel();
    setBusy(true);
    try {
      await api.admin.setPrice({ plant_id: combo.plant_id, pot_id: combo.pot_id, sale_price: price, label: combo.label || null, featured: !!combo.featured });
      onSaved?.(price);
      setEdit(false);
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  if (!edit)
    return (
      <span className={`price-edit ${className}`}>
        {money(combo.price, cur)}
        <button type="button" className="price-edit-btn" onClick={open} title="Modifier le prix (admin)" aria-label="Modifier le prix">✎</button>
      </span>
    );

  return (
    <span className="price-edit editing" onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}>
      <input
        type="number" min="0" step="0.5" autoFocus value={val} disabled={busy}
        onChange={(e) => setVal(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') save(); if (e.key === 'Escape') cancel(); }}
        aria-label="Nouveau prix"
      />
      <span className="price-edit-cur">{cur}</span>
      <button type="button" onClick={save} disabled={busy} aria-label="Enregistrer">✓</button>
      <button type="button" onClick={cancel} disabled={busy} aria-label="Annuler">✕</button>
      {err && <span className="price-edit-err">{err}</span>}
    </span>
  );
}

// Met à jour le prix d'une composition dans les données du catalogue (sans recharger la page)
export const withPrice = (data, plant_id, pot_id, price) => ({
  ...data,
  combos: data.combos.map((c) => (c.plant_id === plant_id && c.pot_id === pot_id ? { ...c, price, is_custom_price: true } : c)),
});
