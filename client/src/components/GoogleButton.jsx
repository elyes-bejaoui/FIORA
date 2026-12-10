import { useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import { isAr } from '../i18n.js';

let scriptPromise;
function loadGoogleScript() {
  scriptPromise ||= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = resolve;
    s.onerror = () => {
      scriptPromise = null;
      reject(new Error('Impossible de charger Google'));
    };
    document.head.appendChild(s);
  });
  return scriptPromise;
}

/** Bouton officiel « Continuer avec Google » (Google Identity Services). */
export default function GoogleButton({ onSuccess }) {
  const ref = useRef(null);
  const [clientId, setClientId] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.auth.config().then((c) => setClientId(c.google_client_id || '')).catch(() => setClientId(''));
  }, []);

  useEffect(() => {
    if (!clientId || !ref.current) return;
    let cancelled = false;
    loadGoogleScript()
      .then(() => {
        if (cancelled) return;
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: async ({ credential }) => {
            setError('');
            try {
              onSuccess(await api.auth.google(credential));
            } catch (e) {
              setError(e.message);
            }
          },
        });
        window.google.accounts.id.renderButton(ref.current, {
          theme: 'outline', size: 'large', text: 'continue_with', shape: 'pill', locale: 'fr', width: 300,
        });
      })
      .catch((e) => setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [clientId, onSuccess]);

  if (clientId === null) return null;
  if (!clientId)
    return (
      <p className="muted small center">
        {isAr() ? 'الدخول عبر غوغل غير مفعّل بعد.' : <>Connexion Google pas encore activée (ajoute <code>GOOGLE_CLIENT_ID</code> dans <code>server/.env</code>).</>}
      </p>
    );
  return (
    <div className="google-btn">
      <div ref={ref} />
      {error && <div className="notice danger small">{error}</div>}
    </div>
  );
}
