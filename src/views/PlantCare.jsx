'use client';
import { lazy, Suspense, useEffect, useState } from 'react';
import { t, pname } from '../i18n.js';
import { Link, useNavigate } from '../router.jsx';
import { useParams } from 'next/navigation';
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
  ['light', 'Lumière'],
  ['water_summer', 'Arrosage en été'],
  ['water_winter', 'Arrosage en hiver'],
  ['temperature', 'Température'],
  ['humidity', 'Humidité'],
  ['soil', 'Terre / substrat'],
  ['fertilizer', 'Engrais'],
  ['repotting', 'Rempotage'],
  ['propagation', 'Multiplication'],
];

// Icônes de la fiche (dessin au trait, couleur du texte)
const ICONS = {
  light: <><circle cx="12" cy="12" r="4" /><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" /></>,
  water_summer: <><path d="M10 4c3.5 4.4 5.5 7 5.5 10a5.5 5.5 0 0 1-11 0C4.5 11 6.5 8.4 10 4Z" /><circle cx="19" cy="5.5" r="2" /><path d="M19 1.5v1M22.5 5.5h1M19 9.5v1" /></>,
  water_winter: <><path d="M10 4c3.5 4.4 5.5 7 5.5 10a5.5 5.5 0 0 1-11 0C4.5 11 6.5 8.4 10 4Z" /><path d="M19 2v7M16 3.8l6 3.4M22 3.8l-6 3.4" /></>,
  temperature: <path d="M9.5 13.5V5a2.5 2.5 0 0 1 5 0v8.5a4.5 4.5 0 1 1-5 0ZM12 9v8" />,
  humidity: <path d="M7 15.5a4 4 0 0 1-.6-8 5.5 5.5 0 0 1 10.6 1.3A3.4 3.4 0 0 1 17 15.5M8 19l-1 2M12 18l-1 2.5M16 19l-1 2" />,
  soil: <path d="M3 20h18M4.5 16.5c2-1.5 4-1.5 6 0s4 1.5 6 0 2.5-1.3 3 0M12 13V6M12 9c0-2.5-1.5-4-4.5-4C7.5 7.5 9 9 12 9ZM12 8c0-2.5 1.5-4 4.5-4 0 2.5-1.5 4-4.5 4Z" />,
  fertilizer: <path d="M6 8h12l-1 13H7L6 8ZM9 8V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V8M12 18v-5M12 14.5c0-1.8-1-3-3-3 0 1.8 1 3 3 3ZM12 14c0-1.8 1-3 3-3 0 1.8-1 3-3 3Z" />,
  repotting: <path d="M5 12h14l-1.5 9h-11L5 12ZM4 12h16M12 9V3M9 6l3-3 3 3" />,
  propagation: <path d="M8 21V11M8 13c0-3-2-5-5-5 0 3 2 5 5 5ZM8 12c0-3 2-5 5-5 0 3-2 5-5 5ZM17 21v-6M17 16.5c0-2-1.3-3.5-3.5-3.5 0 2 1.3 3.5 3.5 3.5ZM17 16c0-2 1.3-3.5 3.5-3.5 0 2-1.3 3.5-3.5 3.5ZM3 21h18" />,
  season: <path d="M4 6h16v15H4zM4 10h16M8 3v5M16 3v5M8 14h2M14 14h2M8 17.5h2" />,
  tox: <path d="M12 12c-3 0-5.5 3.5-5.5 6 0 1.5 1 2.5 2.5 2.5 1.2 0 2-.5 3-.5s1.8.5 3 .5c1.5 0 2.5-1 2.5-2.5 0-2.5-2.5-6-5.5-6ZM5 9a1.6 2.2 0 1 0 .1 0M9.5 4a1.6 2.4 0 1 0 .1 0M14.5 4a1.6 2.4 0 1 0 .1 0M19 9a1.6 2.2 0 1 0 .1 0" />,
  problems: <path d="M12 3.5 21.5 20h-19L12 3.5ZM12 10v4.5M12 17.2v.1" />,
  tunis: <path d="M3 17c2-1.3 4-1.3 6 0s4 1.3 6 0 4-1.3 6 0M3 21c2-1.3 4-1.3 6 0s4 1.3 6 0 4-1.3 6 0M8 13a4 4 0 0 1 8 0M12 3v2M5.6 6.6l1.4 1.4M18.4 6.6 17 8" />,
};
const CareIcon = ({ name }) => (
  <span className="care-ic" aria-hidden="true">
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{ICONS[name]}</svg>
  </span>
);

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
        <figure className="care-visual care-arch">
          {plantPhoto(p) ? <img src={plantPhoto(p)} alt={p.name} /> : <span>{p.emoji}</span>}
          {!p.image_url && p.wiki_image && (
            <figcaption><a href={p.wiki_page} target="_blank" rel="noreferrer">Photo : Wikimedia Commons</a></figcaption>
          )}
        </figure>
        <div>
          <h1>{pname(p)}</h1>
          <p className="care-names">{p.arabic_name && <span className="care-other" lang={isAr() ? 'fr' : 'ar'} dir="auto">{isAr() ? p.name : p.arabic_name}</span>}<em lang="la">{p.latin_name}</em></p>
          {p.description && <p>{p.description}</p>}
          <div className="badges">
            <span className="badge">{CATEGORIES[p.category]?.label}</span>
            <span className={`badge diff-${p.difficulty}`}><span className="m-mesure" aria-hidden="true">{[1, 2, 3].map((n) => <i key={n} className={n <= p.difficulty ? 'on' : ''} />)}</span> {t('Entretien')} : {DIFFICULTY[p.difficulty]}</span>
            <span className={`badge ${tox.cls}`}>{tox.label}</span>
            {WATER_NEED[p.water_need] && <span className="badge">{WATER_NEED[p.water_need].label}</span>}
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
        <section className="care-card wide care-season">
          <h3><CareIcon name="season" />{t("📅 Meilleure saison")}</h3>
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
        {SECTIONS.map(([key, title]) =>
          p[key] ? (
            <section key={key} className="care-card">
              <h3><CareIcon name={key} />{t(title)}</h3>
              <p>{p[key]}</p>
            </section>
          ) : null
        )}
      </div>

      {p.toxicity && (
        <section className={`care-card wide tox-${tox.cls}`}>
          <h3><CareIcon name="tox" />{t("⚠️ Toxicité")}</h3>
          <p>{p.toxicity}</p>
        </section>
      )}
      {problems.length > 0 && (
        <section className="care-card wide care-problems">
          <h3><CareIcon name="problems" />{t("🐛 Problèmes fréquents")}</h3>
          <ul>{problems.map((x, i) => <li key={i}>{x}</li>)}</ul>
        </section>
      )}
      {p.tunis_tips && (
        <section className="care-card wide tunis">
          <h3><CareIcon name="tunis" />{t("🇹🇳 Conseil pour le climat de Tunis")}</h3>
          <p>{p.tunis_tips}</p>
        </section>
      )}
      <div className="no-print"><Reviews plantId={p.id} /></div>
      <p className="print-only small">FIORA — Green Carthage by Elyes · Fiche d’entretien</p>
    </article>
  );
}
