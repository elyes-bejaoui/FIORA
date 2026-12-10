import { useEffect, useMemo, useState } from 'react';
import { t, pname } from '../i18n.js';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import PotPreview, { PlantThumb } from '../components/PotPreview.jsx';
import { CATEGORIES, POT_CATEGORIES, SIZES, TOXICITY, norm, money } from '../utils.js';

export default function Search() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const [plants, setPlants] = useState(null);
  const [catalog, setCatalog] = useState(null);

  useEffect(() => {
    api.dictionary().then(setPlants).catch(() => setPlants([]));
    api.catalog().then(setCatalog).catch(() => {});
  }, []);

  const nq = norm(q.trim());
  const plantHits = useMemo(
    () =>
      (plants || []).filter((p) =>
        !nq ||
        [p.name, p.latin_name, p.arabic_name, p.description, CATEGORIES[p.category]?.label, p.tunis_tips].some((f) => norm(f).includes(nq))
      ),
    [plants, nq]
  );
  const potHits = useMemo(
    () =>
      (catalog?.pots || []).filter((p) =>
        nq && [p.name, p.material, POT_CATEGORIES[p.category]?.long, SIZES[p.size]].some((f) => norm(f).includes(nq))
      ),
    [catalog, nq]
  );
  const minPrice = (potId) => {
    const prices = (catalog?.combos || []).filter((c) => c.pot_id === potId).map((c) => c.price);
    return prices.length ? Math.min(...prices) : null;
  };

  return (
    <div>
      <section className="hero">
        <h1>{t("Recherche")}</h1>
      </section>
      <div className="search-bar">
        <input
          type="search"
          autoFocus
          placeholder={t("🔍 Jasmin, فل, plante grasse, terre cuite, cadeau…")}
          value={q}
          onChange={(e) => setParams(e.target.value ? { q: e.target.value } : {}, { replace: true })}
        />
      </div>

      {!plants ? (
        <div className="loading">{t("Chargement…")}</div>
      ) : (
        <>
          {potHits.length > 0 && (
            <section>
              <h2 className="section-title">🏺 {t('Pots')} ({potHits.length})</h2>
              <div className="card-grid pots">
                {potHits.map((p) => (
                  <div key={p.id} className="pick-card static">
                    <PotPreview pot={p} showPlant={false} height={78} />
                    <strong>{p.name}</strong>
                    <span className="muted small">{POT_CATEGORIES[p.category]?.label} · {SIZES[p.size]}</span>
                    {minPrice(p.id) && <span className="price small">{t('dès')} {money(minPrice(p.id))}</span>}
                  </div>
                ))}
              </div>
            </section>
          )}
          <section>
            <h2 className="section-title">🌿 {t('Plantes')} ({plantHits.length})</h2>
            <div className="dict-grid">
              {plantHits.map((p) => (
                <div key={p.id} className="dict-card">
                  <Link to={`/dictionnaire/${p.id}`}><PlantThumb plant={p} size={72} className="dict-visual" /></Link>
                  <div className="dict-info">
                    <Link to={`/dictionnaire/${p.id}`} className="plain"><strong>{pname(p)}</strong></Link>
                    <em className="muted small">{p.latin_name}</em>
                    <div className="badges">
                      <span className="badge">{CATEGORIES[p.category]?.icon} {CATEGORIES[p.category]?.label}</span>
                      <span className={`badge ${TOXICITY[p.toxicity_level]?.cls}`}>{TOXICITY[p.toxicity_level]?.label}</span>
                    </div>
                    <div className="row-btns tight">
                      <Link to={`/dictionnaire/${p.id}`} className="link small">{t("Fiche d’entretien")}</Link>
                      {p.in_shop ? <Link to={`/composer?plant=${p.id}`} className="link small">{t("🪴 Composer")}</Link> : null}
                    </div>
                  </div>
                </div>
              ))}
              {plantHits.length === 0 && <p className="muted">{t('Aucune plante trouvée pour « {q} ».', { q })}</p>}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
