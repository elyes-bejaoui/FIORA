'use client';
import { useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import Modal from '../components/Modal.jsx';
import { money, norm } from '../utils.js';
import Stars from '../components/Stars.jsx';

const fmt = (d) => (d ? new Date(d + 'Z').toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : '—');

function Accounts() {
  const [users, setUsers] = useState(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [role, setRole] = useState('all');
  const [openId, setOpenId] = useState(null);

  const load = () => api.admin.users().then(setUsers).catch((e) => setError(e.message));
  useEffect(() => {
    load();
  }, []);

  const list = useMemo(() => {
    if (!users) return [];
    const nq = norm(q);
    return users.filter(
      (u) =>
        (role === 'all' || (role === 'blocked' ? u.is_blocked : u.role === role)) &&
        (!nq || [u.name, u.email, u.phone, u.city].some((f) => norm(f).includes(nq)))
    );
  }, [users, q, role]);

  if (error) return <div className="notice danger">{error}</div>;
  if (!users) return <div className="loading">Chargement des comptes…</div>;

  const stats = {
    total: users.length,
    google: users.filter((u) => u.has_google).length,
    buyers: users.filter((u) => u.orders_count > 0).length,
    revenue: users.reduce((s, u) => s + u.total_spent, 0),
  };

  return (
    <div>
      <div className="stats">
        <Stat label="Comptes" value={stats.total} />
        <Stat label="Connectés avec Google" value={stats.google} />
        <Stat label="Clients ayant commandé" value={stats.buyers} />
        <Stat label="Chiffre d’affaires des comptes" value={money(stats.revenue)} accent />
      </div>

      <div className="filters">
        <input type="search" className="grow" placeholder="🔍 Nom, email, téléphone, ville…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="all">Tous les comptes</option>
          <option value="client">Clients</option>
          <option value="admin">Administrateurs</option>
          <option value="blocked">Bloqués</option>
        </select>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Compte</th><th>Téléphone</th><th>Ville</th><th>Connexion</th><th>Rôle</th>
              <th className="num">Commandes</th><th className="num">Total</th><th>Inscrit le</th><th>Dernière visite</th>
            </tr>
          </thead>
          <tbody>
            {list.map((u) => (
              <tr key={u.id} className="clickable" onClick={() => setOpenId(u.id)}>
                <td>
                  <div className="user-cell">
                    <Avatar u={u} />
                    <div>
                      <strong>{u.name}</strong>
                      <div className="muted small">{u.email}</div>
                    </div>
                  </div>
                </td>
                <td>{u.phone || '—'}</td>
                <td>{u.city || '—'}</td>
                <td>{[u.has_google && 'Google', u.has_password && 'Email'].filter(Boolean).join(' + ')}</td>
                <td>
                  <span className={`tag ${u.role === 'admin' ? 'tag-premium' : 'tag-normal'}`}>{u.role}</span>{' '}
                  {u.is_blocked && <span className="badge danger">bloqué</span>}
                </td>
                <td className="num">{u.orders_count}</td>
                <td className="num">{money(u.total_spent)}</td>
                <td>{fmt(u.created_at)}</td>
                <td>{fmt(u.last_login_at)}</td>
              </tr>
            ))}
            {list.length === 0 && (
              <tr><td colSpan={9} className="muted center">Aucun compte.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {openId && <UserModal id={openId} onClose={() => setOpenId(null)} onChanged={load} />}
    </div>
  );
}

function Stat({ label, value, accent }) {
  return (
    <div className={`stat ${accent ? 'accent' : ''}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function Avatar({ u, big }) {
  const cls = big ? 'avatar' : 'avatar-sm';
  return u.avatar_url ? <img className={cls} src={u.avatar_url} alt="" referrerPolicy="no-referrer" /> : <span className={cls}>{u.name?.[0] || '?'}</span>;
}

function UserModal({ id, onClose, onChanged }) {
  const { user: me } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const load = () => api.admin.user(id).then(setData).catch((e) => setError(e.message));
  useEffect(() => {
    load();
  }, [id]);

  const act = async (fn) => {
    setError('');
    try {
      await fn();
      await load();
      onChanged();
    } catch (e) {
      setError(e.message);
    }
  };

  if (!data) return <Modal title="Compte" onClose={onClose}>{error ? <div className="notice danger">{error}</div> : <p className="muted">Chargement…</p>}</Modal>;
  const { user: u, orders, sessions } = data;
  const isMe = u.id === me.id;

  return (
    <Modal title={u.name} onClose={onClose} wide>
      <div className="profile-head">
        <Avatar u={u} big />
        <div>
          <strong>{u.email}</strong>
          <div className="badges">
            <span className={`tag ${u.role === 'admin' ? 'tag-premium' : 'tag-normal'}`}>{u.role}</span>
            {u.has_google && <span className="badge">Google</span>}
            {u.has_password && <span className="badge">Email + mot de passe</span>}
            {u.is_blocked && <span className="badge danger">Bloqué</span>}
          </div>
        </div>
      </div>

      <div className="detail-grid">
        <Detail label="Téléphone" value={u.phone ? <a href={`tel:${u.phone}`}>{u.phone}</a> : '—'} />
        <Detail label="Ville" value={u.city || '—'} />
        <Detail label="Adresse" value={u.address || '—'} />
        <Detail label="Inscrit le" value={fmt(u.created_at)} />
        <Detail label="Dernière connexion" value={fmt(u.last_login_at)} />
        <Detail label="Nombre de connexions" value={u.login_count} />
        <Detail label="Commandes" value={u.orders_count} />
        <Detail label="Total dépensé" value={money(u.total_spent)} />
        <Detail label="Dernière commande" value={fmt(u.last_order_at)} />
        <Detail label="Sessions actives" value={sessions.length} />
      </div>

      {error && <div className="notice danger">{error}</div>}
      {!isMe && (
        <div className="row-btns">
          <button className="btn" onClick={() => act(() => api.admin.updateUser(u.id, { role: u.role === 'admin' ? 'client' : 'admin' }))}>
            {u.role === 'admin' ? 'Retirer les droits admin' : 'Rendre administrateur'}
          </button>
          <button className="btn" onClick={() => act(() => api.admin.updateUser(u.id, { is_blocked: !u.is_blocked }))}>
            {u.is_blocked ? 'Débloquer' : 'Bloquer le compte'}
          </button>
          <button
            className="btn danger-btn"
            onClick={() => {
              if (confirm(`Supprimer définitivement le compte de ${u.name} ? Ses commandes sont conservées.`)) {
                api.admin.deleteUser(u.id).then(() => { onChanged(); onClose(); }).catch((e) => setError(e.message));
              }
            }}
          >
            Supprimer
          </button>
        </div>
      )}

      <h3>Commandes</h3>
      {orders.length === 0 ? (
        <p className="muted">Aucune commande.</p>
      ) : (
        <div className="orders">
          {orders.map((o) => (
            <div key={o.id} className={`order status-${o.status}`}>
              <div className="order-head"><strong>N°{o.id} · {o.status}</strong><span>{money(o.total)}</span></div>
              <div className="muted small">{fmt(o.created_at)}{o.city ? ` · ${o.city}` : ''}</div>
              <ul>{o.items.map((l, i) => <li key={i}>{l.qty} × {l.plant} + {l.pot} — {money(l.price)}</li>)}</ul>
              {o.note && <p className="small">💬 {o.note}</p>}
            </div>
          ))}
        </div>
      )}

      {sessions.length > 0 && (
        <>
          <h3>Appareils connectés</h3>
          <ul className="small muted">{sessions.map((s, i) => <li key={i}>{fmt(s.created_at)} — {s.user_agent || 'inconnu'}</li>)}</ul>
        </>
      )}
    </Modal>
  );
}

const Detail = ({ label, value }) => (
  <div className="detail">
    <span className="muted small">{label}</span>
    <strong>{value}</strong>
  </div>
);

export default function Admin() {
  const [tab, setTab] = useState('comptes');
  const [pending, setPending] = useState(0);
  const countPending = () => {
    api.admin.reviews().then((r) => setPending(r.filter((x) => x.status === 'en_attente').length)).catch(() => {});
  };
  useEffect(countPending, [tab]);
  return (
    <div>
      <section className="hero">
        <h1>Administration</h1>
        <p>Les comptes clients et les avis à valider.</p>
      </section>
      <div className="tabs">
        <button className={tab === 'comptes' ? 'tab active' : 'tab'} onClick={() => setTab('comptes')}>👥 Comptes</button>
        <button className={tab === 'avis' ? 'tab active' : 'tab'} onClick={() => setTab('avis')}>⭐ Avis {pending > 0 && <span className="count-badge">{pending}</span>}</button>
      </div>
      {tab === 'comptes' ? <Accounts /> : <ReviewsModeration onChange={countPending} />}
    </div>
  );
}

const REVIEW_STATUS = { en_attente: ['À valider', 'warn'], publie: ['Publié', 'ok'], refuse: ['Refusé', 'muted'] };

function ReviewsModeration({ onChange }) {
  const [list, setList] = useState(null);
  const [filter, setFilter] = useState('en_attente');
  const load = () => api.admin.reviews().then(setList);
  useEffect(() => { load(); }, []);
  if (!list) return <div className="loading">Chargement…</div>;
  const shown = list.filter((r) => filter === 'tous' || r.status === filter);
  const act = async (fn) => { await fn(); load(); onChange(); };

  return (
    <section>
      <div className="chips">
        {[['en_attente', 'À valider'], ['publie', 'Publiés'], ['refuse', 'Refusés'], ['tous', 'Tous']].map(([k, l]) => (
          <button key={k} className={filter === k ? 'chip active' : 'chip'} onClick={() => setFilter(k)}>
            {l} ({k === 'tous' ? list.length : list.filter((r) => r.status === k).length})
          </button>
        ))}
      </div>
      <div className="review-grid">
        {shown.map((r) => (
          <article key={r.id} className="review">
            {r.image_url && <a href={r.image_url} target="_blank" rel="noreferrer"><img src={r.image_url} alt="" /></a>}
            <div className="review-body">
              <div className="order-head">
                <Stars value={r.rating} />
                <span className={`badge ${REVIEW_STATUS[r.status][1]}`}>{REVIEW_STATUS[r.status][0]}</span>
              </div>
              {r.comment && <p>{r.comment}</p>}
              <div className="muted small">
                {r.author} ({r.author_email}) · {r.plant_name || 'général'} · {fmt(r.created_at)}
                {r.verified ? <span className="badge ok">Achat vérifié</span> : null}
              </div>
              <div className="row-btns tight">
                {r.status !== 'publie' && <button className="btn small-btn primary" onClick={() => act(() => api.admin.setReviewStatus(r.id, 'publie'))}>✓ Publier</button>}
                {r.status !== 'refuse' && <button className="btn small-btn" onClick={() => act(() => api.admin.setReviewStatus(r.id, 'refuse'))}>Refuser</button>}
                <button className="btn small-btn danger-btn" onClick={() => confirm('Supprimer cet avis ?') && act(() => api.admin.deleteReview(r.id))}>Supprimer</button>
              </div>
            </div>
          </article>
        ))}
        {!shown.length && <p className="muted">Aucun avis ici.</p>}
      </div>
    </section>
  );
}
