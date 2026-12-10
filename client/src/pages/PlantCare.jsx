import { lazy, Suspense, useEffect, useState } from 'react';
import { t, pname } from '../i18n.js';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { CATEGORIES, DIFFICULTY, TOXICITY, WATER_NEED, MONTHS, seasonMonths } from '../utils.js';
import Reviews from '../components/Reviews.jsx';
import { isAr } from '../i18n.js';
import { plantPhoto } from '../components/PotPreview.jsx';
import PlacementScene from '../components/PlacementScene.jsx';
import AskPlantButton from '../components/AskPlant.jsx';
import { useAuth } from '../auth.jsx';

// Chargé seulement pour l'admin (pas dans le site public)
const GrowthPanel = lazy(() => import('../components/GrowthPanel.jsx'));

const SECTIONS = [
  ['light', '☀️', 'Lumière'],
  ['water_summer', '💧', 'Arrosage en été'],
  ['water_winter', '🌧️', 'Arrosage en hiver'],
  ['temperature', '🌡️', 'Température'],
  ['humidity', '💨', 'Humidité'],
  ['soil', '🪨', 'Terre / substrat'],
  ['fertilizer', '🧪', 'Engrais'],
  ['repotting', '🪴', 'Rempotage'],
  ['propagation', '✂️', 'Multiplication'],
];

export default function PlantCare() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const [p, setP] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setP(null);
    api.plant(id).then(setP).catch((e) => setError(e.message));
  }, [id]);

  if (error) return <div className="notice danger">{error}</div>;
  if (!p) return <div className="loading">{t("Chargement…")}</div>;

  const tox = TOXICITY[p.toxicity_level] ?? TOXICITY.faible;
  const problems = (p.problems || '').split('·').map((s) => s.trim()).filter(Boolean).map((s) => s[0].toUpperCase() + s.slice(1));

  return (
    <article className="care">
      <div className="care-actions no-print">
        <button className="btn ghost" onClick={() => navigate(-1)}>{t("← Retour")}</button>
        <button className="btn ghost" onClick={() => window.print()}>{t("🖨️ Imprimer la fiche")}</button>
      </div>

      <header className="care-head">
        <figure className="care-visual">
          {plantPhoto(p) ? <img src={plantPhoto(p)} alt={p.name} /> : <span>{p.emoji}</span>}
          {!p.image_url && p.wiki_image && (
            <figcaption><a href={p.wiki_page} target="_blank" rel="noreferrer">Photo : Wikimedia Commons</a></figcaption>
          )}
        </figure>
        <div>
          <h1>{pname(p)}</h1>
          <p className="muted"><em>{p.latin_name}</em>{p.arabic_name && <> · <span className="arabic">{isAr() ? p.name : p.arabic_name}</span></>}</p>
          {p.description && <p>{p.description}</p>}
          <div className="badges">
            <span className="badge">{CATEGORIES[p.category]?.icon} {CATEGORIES[p.category]?.label}</span>
            <span className={`badge diff-${p.difficulty}`}>{t('Entretien')} : {DIFFICULTY[p.difficulty]}</span>
            <span className={`badge ${tox.cls}`}>{tox.label}</span>
            {WATER_NEED[p.water_need] && <span className="badge">{WATER_NEED[p.water_need].icon} {WATER_NEED[p.water_need].label}</span>}
            {p.cycle === 'annuelle'
              ? <span className="badge annual">{t('🌼 Annuelle')}</span>
              : <span className="badge perennial">{t('🌿 Vivace')}</span>}
          </div>
          {p.cycle === 'annuelle' && (
            <p className="annual-note small">
              {t('Fleur annuelle (non vivace) : elle pousse, fleurit et fait ses graines en une seule saison, puis elle meurt. On la ressème chaque année.')}
              {p.season_note && <><br /><strong>{p.season_note}</strong></>}
            </p>
          )}
          {p.in_shop ? (
            <Link to={`/composer?plant=${p.id}`} className="btn primary no-print">{t("🪴 Composer avec cette plante")}</Link>
          ) : (
            <div className="no-print ask-box">
              <p className="muted small">{t('Pas encore en boutique : dis-nous que tu la veux, on peut te la trouver.')}</p>
              <AskPlantButton plant={p} source="dictionnaire" className="btn primary" />
            </div>
          )}
        </div>
      </header>

      <PlacementScene plant={p} compact />

      {seasonMonths(p).length > 0 && (
        <section className="care-card wide">
          <h3>{t("📅 Meilleure saison")}</h3>
          <div className="months">
            {MONTHS.map((m, i) => (
              <span key={m} className={`month ${seasonMonths(p).includes(i + 1) ? 'on' : ''} ${i + 1 === new Date().getMonth() + 1 ? 'now' : ''}`}>{m}</span>
            ))}
          </div>
          {seasonMonths(p).length === 12 && <p className="muted small">{t("Belle toute l’année.")}</p>}
        </section>
      )}

      {isAdmin && (
        <Suspense fallback={<div className="loading">Chargement…</div>}>
          <GrowthPanel plant={p} />
        </Suspense>
      )}

      {isAr() && <p className="notice small">{t('Les conseils détaillés ci-dessous sont pour l’instant en français.')}</p>}

      <div className="care-grid">
        {SECTIONS.map(([key, icon, title]) =>
          p[key] ? (
            <section key={key} className="care-card">
              <h3>{icon} {t(title)}</h3>
              <p>{p[key]}</p>
            </section>
          ) : null
        )}
      </div>

      {p.toxicity && (
        <section className={`care-card wide tox-${tox.cls}`}>
          <h3>{t("⚠️ Toxicité")}</h3>
          <p>{p.toxicity}</p>
        </section>
      )}
      {problems.length > 0 && (
        <section className="care-card wide">
          <h3>{t("🐛 Problèmes fréquents")}</h3>
          <ul>{problems.map((x, i) => <li key={i}>{x}</li>)}</ul>
        </section>
      )}
      {p.tunis_tips && (
        <section className="care-card wide tunis">
          <h3>{t("🇹🇳 Conseil pour le climat de Tunis")}</h3>
          <p>{p.tunis_tips}</p>
        </section>
      )}
      <div className="no-print"><Reviews plantId={p.id} /></div>
      <p className="print-only small">FIORA — Green Carthage by Elyes · Fiche d’entretien</p>
    </article>
  );
}
