'use client';
import { useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import QR from '../components/QR.jsx';
import { WATER_NEED, siteUrl, norm } from '../utils.js';

/** Étiquettes QR à imprimer et coller sur les pots : le QR ouvre la fiche d'entretien. */
export default function Labels() {
  const [plants, setPlants] = useState(null);
  const [publicUrl, setPublicUrl] = useState('');
  const [selected, setSelected] = useState(new Set());
  const [copies, setCopies] = useState({});
  const [q, setQ] = useState('');
  const [size, setSize] = useState('moyen');

  useEffect(() => {
    api.admin.overview().then((d) => {
      setPlants(d.plants);
      setPublicUrl(d.settings.public_url || '');
      setSelected(new Set(d.plants.filter((p) => p.in_shop && p.stock_qty > 0).map((p) => p.id)));
      setCopies(Object.fromEntries(d.plants.map((p) => [p.id, Math.max(1, p.stock_qty)])));
    });
  }, []);

  const base = siteUrl(publicUrl);
  const isLocal = /localhost|127\.0\.0\.1|192\.168\./.test(base);
  const visible = useMemo(() => (plants || []).filter((p) => !q || norm(p.name).includes(norm(q))), [plants, q]);
  const labels = (plants || []).filter((p) => selected.has(p.id)).flatMap((p) => Array.from({ length: copies[p.id] || 1 }, () => p));

  if (!plants) return <div className="loading">Chargement…</div>;
  const toggle = (id) => {
    const s = new Set(selected);
    s.has(id) ? s.delete(id) : s.add(id);
    setSelected(s);
  };

  return (
    <div>
      <section className="hero row no-print">
        <div>
          <h1>Étiquettes QR</h1>
          <p>Imprime, découpe et colle sur les pots : le client scanne et tombe sur la fiche d’entretien de sa plante.</p>
        </div>
        <button className="btn primary" onClick={() => window.print()} disabled={!labels.length}>🖨️ Imprimer {labels.length} étiquette{labels.length > 1 ? 's' : ''}</button>
      </section>

      {isLocal && (
        <div className="notice no-print">
          ⚠️ Les QR codes pointent vers <strong>{base}</strong>, une adresse qui ne marche que sur ton ordinateur. Mets en ligne l’app puis indique son adresse dans <strong>Coûts → Réglages → Adresse du site</strong> avant d’imprimer.
        </div>
      )}

      <div className="labels-layout">
        <aside className="labels-pick no-print">
          <input type="search" placeholder="🔍 Plante…" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="row-btns tight">
            <button className="linklike" onClick={() => setSelected(new Set(plants.filter((p) => p.in_shop && p.stock_qty > 0).map((p) => p.id)))}>En stock</button>
            <button className="linklike" onClick={() => setSelected(new Set(plants.map((p) => p.id)))}>Toutes</button>
            <button className="linklike" onClick={() => setSelected(new Set())}>Aucune</button>
          </div>
          <label className="small">Taille
            <select value={size} onChange={(e) => setSize(e.target.value)}>
              <option value="petit">Petite (4 × 5 cm)</option>
              <option value="moyen">Moyenne (6 × 7 cm)</option>
              <option value="grand">Grande (8 × 9 cm)</option>
            </select>
          </label>
          <ul>
            {visible.map((p) => (
              <li key={p.id}>
                <label className="toggle">
                  <input type="checkbox" checked={selected.has(p.id)} onChange={() => toggle(p.id)} /> {p.emoji} {p.name}
                </label>
                {selected.has(p.id) && (
                  <input type="number" min="1" max="50" className="copies" value={copies[p.id] || 1} onChange={(e) => setCopies({ ...copies, [p.id]: Math.max(1, Number(e.target.value) || 1) })} title="Nombre d’étiquettes" />
                )}
              </li>
            ))}
          </ul>
        </aside>

        <div className={`labels-sheet size-${size}`}>
          {labels.map((p, i) => (
            <div key={`${p.id}-${i}`} className="label">
              <div className="label-brand">FIORA</div>
              <QR value={`${base}/dictionnaire/${p.id}`} size={size === 'petit' ? 70 : size === 'grand' ? 130 : 100} />
              <strong>{p.name}</strong>
              {p.arabic_name && <span className="arabic">{p.arabic_name}</span>}
              <span className="label-care">☀️ {p.light?.split(/[.,:;]/)[0]?.slice(0, 32)} · {WATER_NEED[p.water_need]?.icon} {WATER_NEED[p.water_need]?.label}</span>
              <span className="label-hint">Scanne-moi pour mes soins 🌿</span>
            </div>
          ))}
          {!labels.length && <p className="muted no-print">Coche les plantes à imprimer.</p>}
        </div>
      </div>
    </div>
  );
}
