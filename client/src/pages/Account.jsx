import Icon from '../components/icons.jsx';
import { useCallback, useEffect, useState } from 'react';
import { t, pname } from '../i18n.js';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import AuthCard from '../components/AuthCard.jsx';
import { money, STATUS_LABELS } from '../utils.js';

export default function Account() {
  const { user, ready } = useAuth();
  if (!ready) return <div className="loading">{t("Chargement…")}</div>;
  return user ? <Profile /> : <LoginForms />;
}

function LoginForms() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  return (
    <div className="auth-page">
      <AuthCard
        onDone={(r) => {
          const next = params.get('next');
          if (next === 'admin' && r.user.role === 'admin') navigate('/admin');
          else if (next === 'panier') navigate('/composer');
        }}
      />
    </div>
  );
}

const STATUS_CLS = { nouvelle: 'warn', 'confirmée': 'ok', en_preparation: 'ok', prete: 'ok', 'livrée': 'ok', 'annulée': 'muted' };

function Profile() {
  const { user, setUser, logout, isAdmin } = useAuth();
  const [form, setForm] = useState({ name: user.name, phone: user.phone || '', city: user.city || '', address: user.address || '' });
  const [pwd, setPwd] = useState({ current_password: '', new_password: '' });
  const [msg, setMsg] = useState('');
  const [orders, setOrders] = useState(null);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  useEffect(() => {
    api.auth.myOrders().then(setOrders).catch(() => setOrders([]));
  }, []);

  const save = async (e) => {
    e.preventDefault();
    setMsg('');
    try {
      const body = { ...form, ...(pwd.new_password ? pwd : {}) };
      const r = await api.auth.update(body);
      setUser(r.user);
      setPwd({ current_password: '', new_password: '' });
      setMsg(t('✓ Profil enregistré'));
    } catch (err) {
      setMsg(err.message);
    }
  };

  return (
    <div>
      <section className="hero row">
        <div className="profile-head">
          <AvatarPicker />
          <div>
            <h1>{t('Bonjour {nom} 🌿', { nom: user.name.split(' ')[0] })}</h1>
            <p className="muted">{user.email} {user.has_google && t('· compte Google')} {isAdmin && <span className="tag tag-premium">{t('Administrateur')}</span>}</p>
          </div>
        </div>
        <button className="btn ghost" onClick={logout}>{t("Se déconnecter")}</button>
      </section>

      {isAdmin && (
        <div className="row-btns">
          <Link to="/couts" className="btn">Coûts & marges</Link>
          <Link to="/admin" className="btn">Administration</Link>
        </div>
      )}

      <div className="settings-grid">
        <form className="preview-card form" onSubmit={save}>
          <h3>{t("Mes informations")}</h3>
          <label>{t('Nom')}<input value={form.name} onChange={set('name')} /></label>
          <label>{t('Téléphone')}<input type="tel" value={form.phone} onChange={set('phone')} /></label>
          <label>{t('Ville / quartier')}<input value={form.city} onChange={set('city')} placeholder={t('La Marsa, Carthage, Ariana…')} /></label>
          <label>{t('Adresse')}<textarea rows={2} value={form.address} onChange={set('address')} /></label>
          <h3>{user.has_password ? t('Changer de mot de passe') : t('Ajouter un mot de passe')}</h3>
          {user.has_password && (
            <label>{t('Mot de passe actuel')}<input type="password" value={pwd.current_password} onChange={(e) => setPwd({ ...pwd, current_password: e.target.value })} autoComplete="current-password" /></label>
          )}
          <label>{t('Nouveau mot de passe')}<input type="password" minLength={8} value={pwd.new_password} onChange={(e) => setPwd({ ...pwd, new_password: e.target.value })} autoComplete="new-password" /></label>
          <button className="btn primary">{t("Enregistrer")}</button>
          {msg && <p className="small">{msg}</p>}
        </form>

        <div className="preview-card">
          <h3>{t("Mes commandes")}</h3>
          {!orders ? (
            <p className="muted">{t('Chargement…')}</p>
          ) : orders.length === 0 ? (
            <p className="muted">{t('Aucune commande pour l’instant.')} <Link to="/composer">{t('Composer ma première plante →')}</Link></p>
          ) : (
            <div className="orders">
              {orders.map((o) => (
                <div key={o.id} className={`order status-${o.status}`}>
                  <div className="order-head">
                    <strong>N°{o.id}</strong>
                    <span className={`badge ${STATUS_CLS[o.status]}`}>{STATUS_LABELS[o.status]}</span>
                  </div>
                  <div className="muted small">{new Date(o.created_at + 'Z').toLocaleString('fr-FR')}</div>
                  <ul>{o.items.map((l, i) => <li key={i}>{l.qty} × {l.plant} + {l.pot}</li>)}</ul>
                  <strong>{money(o.total)}</strong>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** Photo de profil : clic pour en choisir une. */
function AvatarPicker() {
  const { user, setUser } = useAuth();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  return (
    <div className="avatar-picker">
      <label className="avatar-edit" title={t('Changer ma photo')}>
        {user.avatar_url ? <img className="avatar big" src={user.avatar_url} alt="" referrerPolicy="no-referrer" /> : <span className="avatar big">{user.name[0]}</span>}
        <span className="avatar-cam">{busy ? '…' : <Icon name="camera" size={17} />}</span>
        <input
          type="file"
          accept="image/*"
          hidden
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (!f) return;
            setBusy(true);
            setErr('');
            try {
              setUser((await api.auth.uploadAvatar(f)).user);
            } catch (ex) {
              setErr(ex.message);
            } finally {
              setBusy(false);
            }
          }}
        />
      </label>
      {user.avatar_url && (
        <button type="button" className="linklike small" onClick={async () => setUser((await api.auth.removeAvatar()).user)}>
          {t('Retirer la photo')}
        </button>
      )}
      {err && <span className="small neg">{err}</span>}
    </div>
  );
}
