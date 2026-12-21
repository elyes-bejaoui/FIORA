import { useEffect, useState } from 'react';
import { t, pname } from '../i18n.js';

/** Bouton « Installer l'app » sur Android/Chrome (événement beforeinstallprompt). */
export default function InstallHint() {
  const [evt, setEvt] = useState(null);

  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setEvt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  if (!evt) return null;
  return (
    <button
      className="install-btn"
      onClick={async () => {
        evt.prompt();
        await evt.userChoice;
        setEvt(null);
      }}
    >
      {t("📲 Installer FIORA sur ce téléphone")}
    </button>
  );
}
