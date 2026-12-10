import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { money } from '../utils.js';
import { PlantThumb } from './PotPreview.jsx';
import { PlantForm } from './AdminForms.jsx';
import { OCCASIONS } from '../gifts.js';

const OCC = Object.fromEntries(OCCASIONS.map((o) => [o.key, `${o.icon} ${o.label}`]));
const fmtDate = (d) => (d ? new Date(d.replace(' ', 'T') + 'Z').toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' }) : '—');

/** Plantes demandées par les clients (« La demander à FIORA »). */
export function DemandTab({ data, reload }) {
  const [rows, setRows] = useState(null);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const load = () => api.admin.plantRequests().then(setRows).catch((e) => setError(e.message));
  useEffect(() => {
    load();
  }, []);

  const reset = async (r) => {
    if (!confirm(`Remettre à zéro les demandes pour « ${r.name} » ? (par ex. après l’avoir achetée)`)) return;
    await api.admin.resetPlantRequests(r.id);
    load();
  };

  if (error) return <p className="notice danger">{error}</p>;
  if (!rows) return <p className="loading">Chargement…</p>;

  const max = Math.max(1, ...rows.map((r) => r.last30 || 0));
  return (
    <section>
      <p className="muted small">
        Chaque fois qu’un client clique sur « La demander à FIORA » (page Cadeaux ou fiche du dictionnaire), la demande est comptée ici — une fois par
        personne et par jour. Les plus demandées en haut : c’est ta liste de courses chez le fournisseur.
      </p>
      {rows.length === 0 ? (
        <p className="notice">Pas encore de demande. Elles apparaîtront ici dès que des clients cliqueront sur « La demander à FIORA ».</p>
      ) : (
        <div className="demand-list">
          {rows.map((r, i) => {
            const plant = data.plants.find((p) => p.id === r.id);
            return (
              <div key={r.id} className="demand-row">
                <span className="demand-rank">{i + 1}</span>
                <PlantThumb plant={r} size={52} />
                <div className="grow">
                  <strong>{r.name}</strong>{' '}
                  {r.in_shop ? <span className="badge ok small">en boutique · stock {r.stock_qty}</span> : <span className="badge warn small">pas en boutique</span>}
                  <div className="demand-bar"><span style={{ width: `${((r.last30 || 0) / max) * 100}%` }} /></div>
                  <div className="muted small">
                    <strong>{r.last30 || 0}</strong> demande(s) ces 30 jours · {r.total} au total · dernière le {fmtDate(r.last_at)}
                    {r.occasions.length > 0 && <> · {r.occasions.map((o) => `${OCC[o.occasion] || o.occasion} ×${o.n}`).join(', ')}</>}
                  </div>
                </div>
                <div className="row-btns">
                  {plant && <button className="btn small-btn" onClick={() => setEditing(plant)}>{r.in_shop ? 'Modifier' : '🛒 Mettre en boutique'}</button>}
                  <button className="btn small-btn ghost" onClick={() => reset(r)} title="Remettre à zéro">↺</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {editing && (
        <PlantForm
          plant={{ ...editing, in_shop: 1 }}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
            load();
          }}
        />
      )}
    </section>
  );
}

export const B2B_STATUS = {
  nouveau: { label: '🆕 Nouveau', cls: 'warn' },
  contacte: { label: '📞 Contacté', cls: '' },
  devis: { label: '📝 Devis envoyé', cls: '' },
  signe: { label: '✅ Contrat signé', cls: 'ok' },
  perdu: { label: '✖ Perdu', cls: 'danger' },
};

/** Demandes de devis des entreprises. */
export function BusinessTab({ currency }) {
  const [rows, setRows] = useState(null);
  const [info, setInfo] = useState(null);
  const [filter, setFilter] = useState('open');
  const [error, setError] = useState('');
  const load = () => api.admin.businessRequests().then(setRows).catch((e) => setError(e.message));
  useEffect(() => {
    load();
    api.businessInfo().then(setInfo).catch(() => {});
  }, []);

  const update = async (r, patch) => {
    const saved = await api.admin.updateBusinessRequest(r.id, patch);
    setRows((rs) => rs.map((x) => (x.id === r.id ? saved : x)));
  };
  const del = async (r) => {
    if (!confirm(`Supprimer la demande de « ${r.company} » ?`)) return;
    await api.admin.deleteBusinessRequest(r.id);
    load();
  };

  if (error) return <p className="notice danger">{error}</p>;
  if (!rows) return <p className="loading">Chargement…</p>;

  const signed = rows.filter((r) => r.status === 'signe');
  const monthly = signed.reduce((s, r) => s + (r.monthly_price || 0), 0);
  const list = rows.filter((r) => (filter === 'open' ? !['signe', 'perdu'].includes(r.status) : filter === 'all' ? true : r.status === filter));

  return (
    <section>
      <div className="stats">
        <div className="stat"><span>Demandes à traiter</span><strong>{rows.filter((r) => !['signe', 'perdu'].includes(r.status)).length}</strong></div>
        <div className="stat"><span>Contrats signés</span><strong>{signed.length}</strong></div>
        <div className="stat accent"><span>Revenu mensuel des contrats</span><strong>{money(monthly, currency)}</strong></div>
      </div>
      <div className="row-btns">
        <select value={filter} onChange={(e) => setFilter(e.target.value)} style={{ width: 'auto' }}>
          <option value="open">À traiter (nouveaux, contactés, devis)</option>
          <option value="all">Toutes</option>
          {Object.entries(B2B_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <a className="btn ghost" href="/entreprises" target="_blank" rel="noreferrer">Voir la page entreprises ↗</a>
      </div>
      {list.length === 0 && <p className="notice">Aucune demande ici pour l’instant. Partage la page « Entreprises » aux cafés, bureaux et restaurants du quartier !</p>}
      {list.map((r) => (
        <div key={r.id} className={`order b2b-card status-${r.status}`}>
          <div className="order-head">
            <div>
              <strong>{r.company}</strong> · {info?.types?.[r.business_type] || r.business_type}
              <div className="muted small">
                {fmtDate(r.created_at)} · {r.contact_name} · <a href={`tel:${r.phone}`}>{r.phone}</a>
                {r.email && <> · <a href={`mailto:${r.email}`}>{r.email}</a></>}
                {r.city && <> · {r.city}</>}
              </div>
            </div>
            <select value={r.status} onChange={(e) => update(r, { status: e.target.value })} style={{ width: 'auto' }}>
              {Object.entries(B2B_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </div>
          <div className="badges">
            <span className="badge">Formule : {info?.formulas?.[r.formula] || r.formula}</span>
            {r.space_size && <span className="badge">Espace : {r.space_size}</span>}
            {r.plants_count && <span className="badge">≈ {r.plants_count} plantes</span>}
            {r.light && <span className="badge">Lumière : {r.light}</span>}
          </div>
          {r.message && <p className="b2b-msg">💬 {r.message}</p>}
          <div className="b2b-admin">
            <label>Note interne<textarea rows={2} defaultValue={r.admin_note || ''} onBlur={(e) => e.target.value !== (r.admin_note || '') && update(r, { admin_note: e.target.value })} placeholder="ex. RDV mardi 10h, 8 plantes, devis 120 DT/mois" /></label>
            {r.status === 'signe' && (
              <label>Montant mensuel ({currency})<input type="number" min="0" step="5" defaultValue={r.monthly_price ?? ''} onBlur={(e) => update(r, { monthly_price: e.target.value === '' ? null : e.target.value })} /></label>
            )}
          </div>
          <div className="row-btns end">
            <a className="btn small-btn" href={`https://wa.me/${r.phone.replace(/\D/g, '').replace(/^(\d{8})$/, '216$1')}`} target="_blank" rel="noreferrer">💬 WhatsApp</a>
            <button className="btn small-btn ghost" onClick={() => del(r)}>🗑️</button>
          </div>
        </div>
      ))}
    </section>
  );
}
