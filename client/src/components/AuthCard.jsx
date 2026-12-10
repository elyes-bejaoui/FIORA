import { useCallback, useState } from 'react';
import { t, pname } from '../i18n.js';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import GoogleButton from './GoogleButton.jsx';

/** Carte Connexion / Inscription (Google + email), utilisée sur l'accueil et la page Compte. */
export default function AuthCard({ onDone, initialMode = 'login', className = '' }) {
  const { signedIn } = useAuth();
  const [mode, setMode] = useState(initialMode);
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const done = useCallback(
    (r) => {
      signedIn(r);
      onDone?.(r);
    },
    [signedIn, onDone]
  );

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      done(mode === 'login' ? await api.auth.login(form) : await api.auth.register(form));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`preview-card auth-card ${className}`}>
      <div className="auth-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'active' : ''} onClick={() => { setMode('login'); setError(''); }}>
          {t('Se connecter')}
        </button>
        <button type="button" role="tab" aria-selected={mode === 'register'} className={mode === 'register' ? 'active' : ''} onClick={() => { setMode('register'); setError(''); }}>
          {t('Créer un compte')}
        </button>
      </div>
      <p className="muted small">{mode === 'login' ? t('Content de te revoir 🌿') : t('Suis tes commandes, laisse des avis et commande plus vite.')}</p>

      <GoogleButton onSuccess={done} />
      <div className="or"><span>{t("ou avec ton email")}</span></div>

      <form className="form" onSubmit={submit}>
        {mode === 'register' && (
          <>
            <label>{t('Nom complet *')}<input required value={form.name} onChange={set('name')} autoComplete="name" /></label>
            <label>{t('Téléphone')}<input type="tel" value={form.phone} onChange={set('phone')} autoComplete="tel" /></label>
          </>
        )}
        <label>{t('Email *')}<input required type="email" value={form.email} onChange={set('email')} autoComplete="email" /></label>
        <label>
          {t('Mot de passe *')}{mode === 'register' && <span className="muted small"> {t('(8 caractères minimum)')}</span>}
          <input required type="password" minLength={mode === 'register' ? 8 : undefined} value={form.password} onChange={set('password')} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
        </label>
        {error && <div className="notice danger">{error}</div>}
        <button className="btn primary block" disabled={busy}>{busy ? '…' : mode === 'login' ? t('Se connecter') : t('Créer mon compte')}</button>
      </form>
    </div>
  );
}
