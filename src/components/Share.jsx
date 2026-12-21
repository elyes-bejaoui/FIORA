import { useState } from 'react';
import { t, pname } from '../i18n.js';
import Modal from './Modal.jsx';
import QR from './QR.jsx';

/** Bouton « Partager » : lien à copier, Facebook, WhatsApp, Messenger, QR code. */
export default function ShareButton({ url, title, className = 'btn ghost', label }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const isLocal = /localhost|127\.0\.0\.1|192\.168\./.test(url);

  const nativeShare = async () => {
    try {
      await navigator.share({ title, url });
      return true;
    } catch {
      return false;
    }
  };

  return (
    <>
      <button
        type="button"
        className={className}
        onClick={async () => {
          // Sur téléphone : feuille de partage native (Facebook, WhatsApp, Instagram…)
          if (navigator.share && window.matchMedia('(max-width: 860px)').matches && (await nativeShare())) return;
          setOpen(true);
        }}
      >
        {label ?? t('🔗 Partager')}
      </button>
      {open && (
        <Modal title={t("Partager")} onClose={() => setOpen(false)}>
          <p className="muted small">{title}</p>
          <div className="share-link">
            <input readOnly value={url} onFocus={(e) => e.target.select()} />
            <button
              className="btn primary"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(url);
                } catch {}
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
            >
              {copied ? t('✓ Copié') : t('Copier')}
            </button>
          </div>
          <div className="share-grid">
            <a className="btn share-fb" href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target="_blank" rel="noreferrer">Facebook</a>
            <a className="btn whatsapp" href={`https://wa.me/?text=${encodeURIComponent(`${title}\n${url}`)}`} target="_blank" rel="noreferrer">WhatsApp</a>
          </div>
          <div className="center">
            <QR value={url} size={150} />
            <p className="muted small">{t("QR code du lien (pour une affiche ou une story)")}</p>
          </div>
          {isLocal && (
            <p className="notice small">
              ⚠️ Ce lien utilise l’adresse de ton ordinateur : il ne marchera pour tes clients qu’une fois l’app en ligne. Indique l’adresse du site dans <strong>Coûts → Réglages</strong>.
            </p>
          )}
        </Modal>
      )}
    </>
  );
}
