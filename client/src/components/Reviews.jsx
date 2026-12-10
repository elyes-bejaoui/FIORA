import { useEffect, useState } from 'react';
import { t, pname } from '../i18n.js';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import Stars from './Stars.jsx';

/** Avis clients publiés + formulaire pour en laisser un (après validation par FIORA). */
export default function Reviews({ plantId, plants, title = '⭐ Avis clients', limit = 12, allowForm = true }) {
  const { user } = useAuth();
  const [list, setList] = useState(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    api.reviews(plantId, limit).then(setList).catch(() => setList([]));
  }, [plantId, limit]);

  if (!list) return null;
  const avg = list.length ? list.reduce((s, r) => s + r.rating, 0) / list.length : 0;

  return (
    <section className="reviews">
      <div className="reviews-head">
        <h2 className="section-title">{t(title)}</h2>
        {list.length > 0 && (
          <span className="muted"><Stars value={avg} /> {avg.toFixed(1)} · {list.length} {t('avis')}</span>
        )}
      </div>

      {list.length === 0 && <p className="muted">{t("Pas encore d’avis. Sois le premier à partager une photo de ta plante chez toi !")}</p>}
      <div className="review-grid">
        {list.map((r) => (
          <article key={r.id} className="review">
            {r.image_url && <img src={r.image_url} alt={`Photo de ${r.author}`} loading="lazy" />}
            <div className="review-body">
              <Stars value={r.rating} />
              {r.comment && <p>{r.comment}</p>}
              <div className="muted small">
                {r.author}
                {r.verified ? <span className="badge ok">{t("Achat vérifié")}</span> : null}
                {!plantId && r.plant_name && <> · {r.plant_name}</>}
              </div>
            </div>
          </article>
        ))}
      </div>

      {allowForm &&
        (user ? (
          open ? (
            <ReviewForm plantId={plantId} plants={plants} onDone={() => setOpen(false)} />
          ) : (
            <button className="btn" onClick={() => setOpen(true)}>{t("📷 Laisser un avis avec photo")}</button>
          )
        ) : (
          <p className="small"><Link to="/compte">{t('Connecte-toi')}</Link> {t('pour laisser un avis avec une photo de ta plante.')}</p>
        ))}
    </section>
  );
}

function ReviewForm({ plantId, plants, onDone }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [plant, setPlant] = useState(plantId || '');
  const [image, setImage] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  if (msg === 'ok')
    return (
      <div className="notice ok">
        {t('Merci ! 🌿 Ton avis sera publié après vérification.')} <button className="linklike" onClick={onDone}>{t('Fermer')}</button>
      </div>
    );

  return (
    <form
      className="preview-card form review-form"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setMsg('');
        try {
          await api.postReview({ plant_id: plant || null, rating, comment, image_url: image });
          setMsg('ok');
        } catch (err) {
          setMsg(err.message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <h3>{t("Ton avis")}</h3>
      {!plantId && plants && (
        <label>
          {t('Quelle plante ?')}
          <select value={plant} onChange={(e) => setPlant(e.target.value)}>
            <option value="">{t("— Général —")}</option>
            {plants.map((p) => <option key={p.id} value={p.id}>{pname(p)}</option>)}
          </select>
        </label>
      )}
      <label>{t('Note')}<Stars value={rating} onChange={setRating} size="1.6rem" /></label>
      <label>{t('Commentaire')}<textarea rows={3} maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)} placeholder={t("Comment se porte ta plante ?")} /></label>
      <div className="photo-input">
        {image && <img src={image} alt="" />}
        <label className="btn ghost">
          {image ? t('Changer la photo') : t('📷 Ajouter une photo')}
          <input
            type="file"
            accept="image/*"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              setBusy(true);
              try {
                setImage((await api.uploadReviewPhoto(f)).url);
              } catch (err) {
                setMsg(err.message);
              } finally {
                setBusy(false);
              }
            }}
          />
        </label>
      </div>
      {msg && msg !== 'ok' && <div className="notice danger">{msg}</div>}
      <div className="row-btns end">
        <button type="button" className="btn ghost" onClick={onDone}>{t("Annuler")}</button>
        <button className="btn primary" disabled={busy}>{busy ? '…' : t('Envoyer')}</button>
      </div>
    </form>
  );
}
