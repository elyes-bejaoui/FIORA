'use client';
import Icon from '../components/icons.jsx';
import { useEffect, useMemo, useState } from 'react';
import { t, pname } from '../i18n.js';
import { Link, useSearchParams } from '../router.jsx';
import { api } from '../api.js';
import PotPreview, { plantPhoto } from '../components/PotPreview.jsx';
import { FavButton } from '../components/Favorites.jsx';
import { productsFrom, ProductImage } from './Shop.jsx';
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
  const shop = useMemo(() => new Map(productsFrom(catalog).map((x) => [x.plant.id, x])), [catalog]);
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
          <section>
            <h2 className="section-title">{t('Plantes')} <span className="sr-count">{plantHits.length}</span></h2>
            <div className="sr-grid">
              {plantHits.map((p) => {
                const item = shop.get(p.id);
                const out = item && item.stock <= 0;
                const tox = TOXICITY[p.toxicity_level];
                const cat = CATEGORIES[p.category];
                const main = item ? `/c/${p.id}/${item.pot.id}` : `/dictionnaire/${p.id}`;
                return (
                  <article key={p.id} className="sr-card">
                    <Link to={main} className="sr-img">
                      <ProductImage src={item?.photo || plantPhoto(p)} alt={pname(p)} emoji={p.emoji} />
                      {cat && <span className="sr-cat">{cat.label}</span>}
                      <FavButton plantId={p.id} className="sr-fav" />
                    </Link>
                    <div className="sr-body">
                      <Link to={main} className="sr-name">{pname(p)}</Link>
                      {p.latin_name && <em className="sr-latin">{p.latin_name}</em>}
                      <div className="sr-tags">
                        {tox && <span className={`sr-tag ${tox.cls}`}>{t(tox.label)}</span>}
                        {item && <span className={`sr-tag ${out ? 'danger' : 'ok'}`}>{out ? t('Épuisé') : t('En stock')}</span>}
                      </div>
                      <div className="sr-foot">
                        {item && !out ? (
                          <Link to={main} className="sr-buy">{t('Voir')} · <strong>{money(item.price, catalog.currency)}</strong></Link>
                        ) : (
                          <span className="sr-na">{item ? t('Bientôt de retour') : t('Pas encore en vente')}</span>
                        )}
                        <Link to={`/dictionnaire/${p.id}`} className="sr-care" title={t("Fiche d’entretien")} aria-label={t("Fiche d’entretien")}><Icon name="book" size={20} /></Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
            {plantHits.length === 0 && <p className="sr-empty">{t('Aucune plante trouvée pour « {q} ».', { q })}</p>}
          </section>

          {potHits.length > 0 && (
            <section>
              <h2 className="section-title">{t('Pots')} <span className="sr-count">{potHits.length}</span></h2>
              <div className="sr-grid pots">
                {potHits.map((p) => (
                  <article key={p.id} className="sr-card pot">
                    <div className="sr-potimg">
                      {p.image_url ? <img src={p.image_url} alt={p.name} /> : <PotPreview pot={p} showPlant={false} fit height={110} />}
                    </div>
                    <div className="sr-body">
                      <span className="sr-name">{p.name}</span>
                      <span className="sr-latin">{POT_CATEGORIES[p.category]?.label} · {SIZES[p.size] ? t(SIZES[p.size]) : p.size}</span>
                      {minPrice(p.id) && <span className="sr-from">{t('dès')} <strong>{money(minPrice(p.id), catalog?.currency)}</strong></span>}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
