import { useEffect, useState } from 'react';
import { t, pname, isAr } from '../i18n.js';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { CompositionImage, PlantThumb } from '../components/PotPreview.jsx';
import Reviews from '../components/Reviews.jsx';
import AuthCard from '../components/AuthCard.jsx';
import { useAuth } from '../auth.jsx';
import { PackCollage } from './ShareView.jsx';
import { money, inSeason, MONTHS } from '../utils.js';

const PROMISES = [
  ['🪴', 'Rempotée et décorée', 'Chaque plante arrive dans son pot en terre cuite, avec terreau de qualité et cailloux ou pierres de mer.'],
  ['💡', 'Le bon pot, conseillé', 'Choisis ta plante : on te propose le pot qui lui convient (taille, arrosage, style).'],
  ['📖', 'La fiche d’entretien offerte', 'Lumière, arrosage été / hiver, conseils pour le climat de Tunis : tout est expliqué.'],
];

const STEPS = [
  ['1', 'Choisis ta plante', 'Plantes d’intérieur, fleuries, grasses… avec leur niveau d’entretien.'],
  ['2', 'Choisis ton pot et sa couleur', ''],
  ['3', 'On prépare ta composition', 'Rempotage, finition décorative, et on convient ensemble du jour de remise.'],
];

export const FACEBOOK_URL = 'https://www.facebook.com/profile.php?id=61595878661464';
export const INSTAGRAM_URL = 'https://www.instagram.com/fioraa_2026/';

export default function Home() {
  const { user, ready, isAdmin } = useAuth();
  const [data, setData] = useState(null);
  useEffect(() => {
    api.catalog().then(setData).catch(() => setData({ plants: [], pots: [], combos: [], packs: [] }));
  }, []);

  const plants = data?.plants ?? [];
  const pots = data?.pots ?? [];
  // Coups de cœur : les compositions avec une vraie photo d'abord
  const featured = (data?.combos ?? []).filter((c) => c.featured).sort((a, b) => !!b.image_url - !!a.image_url).slice(0, 6);
  // Vraies photos FIORA : compositions photographiées + plantes avec ta photo (pas les photos Wikipédia)
  const realPhotos = (() => {
    const seen = new Set();
    const out = [];
    for (const c of data?.combos ?? []) {
      if (!c.image_url || seen.has(c.image_url)) continue;
      const p = plants.find((x) => x.id === c.plant_id);
      const po = pots.find((x) => x.id === c.pot_id);
      if (!p || !po) continue;
      seen.add(c.image_url);
      out.push({ key: `c${c.plant_id}-${c.pot_id}`, url: c.image_url, plant: p, sub: po.name, price: c.price, to: `/c/${p.id}/${po.id}` });
    }
    for (const p of plants) {
      if (!/^(https:\/\/[\w-]+\.public\.blob\.vercel-storage\.com)?\/uploads\//.test(p.image_url || '') || seen.has(p.image_url)) continue;
      seen.add(p.image_url);
      out.push({ key: `p${p.id}`, url: p.image_url, plant: p, sub: null, price: null, to: `/composer?plant=${p.id}` });
    }
    // Les plantes disponibles d'abord
    return out.sort((a, b) => (b.plant.stock_qty > 0) - (a.plant.stock_qty > 0));
  })();
  const month = new Date().getMonth() + 1;
  const seasonal = plants.filter((p) => inSeason(p, month) && p.stock_qty > 0);
  const facebook = data?.facebook_url || FACEBOOK_URL;
  const instagram = data?.instagram_url || INSTAGRAM_URL;
  const find = (c) => [plants.find((p) => p.id === c.plant_id), pots.find((p) => p.id === c.pot_id)];
  const minPrice = data?.combos?.length ? Math.min(...data.combos.filter((c) => plants.find((p) => p.id === c.plant_id)?.stock_qty > 0).map((c) => c.price)) : null;
  const wa = data?.whatsapp && !data.whatsapp.includes('X') ? `https://wa.me/${data.whatsapp}?text=${encodeURIComponent(t("Bonjour FIORA 🌿, j’aimerais des conseils pour une plante."))}` : null;

  return (
    <div className="home">
      {/* ------------------------------ Héros ------------------------------ */}
      <section className="home-hero">
        <div className="home-hero-text">
          <img src="/images/logo.png" alt="FIORA — Plantes & décoration, Carthage" className="hero-logo" />
          <h1>{t("De jolies plantes, de beaux pots et un peu de verdure.")}</h1>
          <p>{t("Ta plante, ton pot, ta couleur : on rempote et on décore pour toi.")}</p>
          <div className="row-btns">
            <Link to="/composer" className="btn primary big">{t("🪴 Composer ma plante")}</Link>
            <Link to="/cadeaux" className="btn big light">{t("🎁 Idées cadeaux")}</Link>
            <a href={facebook} target="_blank" rel="noreferrer" className="btn big share-fb">{t("📘 FIORA sur Facebook")}</a>
            <a href={instagram} target="_blank" rel="noreferrer" className="btn big insta">{t("📸 FIORA sur Instagram")}</a>
          </div>
          {Number.isFinite(minPrice) && <p className="hero-note">{t('Compositions à partir de {prix} · Carthage, Tunisie', { prix: money(minPrice, data.currency) })}</p>}
        </div>

        <div className="home-hero-auth">
          {!ready ? null : user ? (
            <div className="preview-card welcome-card">
              <h2>{t('Bonjour {nom} 🌿', { nom: user.name.split(' ')[0] })}</h2>
              <p className="muted">{t("Content de te revoir sur FIORA.")}</p>
              <Link to="/composer" className="btn primary block">{t("🪴 Composer une plante")}</Link>
              <Link to="/compte" className="btn block">{t("👤 Mon compte et mes commandes")}</Link>
              {isAdmin && (
                <div className="row-btns">
                  <Link to="/couts" className="btn small-btn">📊 Coûts & ventes</Link>
                  <Link to="/admin" className="btn small-btn">🛡️ Admin</Link>
                </div>
              )}
            </div>
          ) : (
            <AuthCard />
          )}
        </div>
      </section>

      {/* ---------------------------- Promesses ---------------------------- */}
      <section className="promises">
        {PROMISES.map(([icon, title, text]) => (
          <div key={title} className="promise">
            <span className="promise-icon">{icon}</span>
            <strong>{t(title)}</strong>
          </div>
        ))}
      </section>

      {/* ------------------------ Vraies photos FIORA ------------------------ */}
      {realPhotos.length > 0 && (
        <section>
          <div className="section-head">
            <h2 className="section-title">{t("📸 Nos vraies plantes, préparées par FIORA")}</h2>
            <Link to="/composer" className="link">{t("Composer la mienne →")}</Link>
          </div>
          <div className="hscroll real-photos">
            {realPhotos.map((r) => (
              <Link key={r.key} to={r.to} className="real-photo-card">
                <img src={r.url} alt={pname(r.plant)} loading="lazy" />
                <span className={`real-photo-badge ${r.plant.stock_qty > 0 ? 'ok' : ''}`}>
                  {r.plant.stock_qty > 0 ? t("Disponible") : t("Sur commande")}
                </span>
                <div className="real-photo-info">
                  <strong>{pname(r.plant)}</strong>
                  {r.sub && <span className="small">{r.sub}</span>}
                  {r.price != null && <span className="price">{money(r.price, data.currency)}</span>}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* --------------------------- Coups de cœur --------------------------- */}
      {featured.length > 0 && (
        <section>
          <div className="section-head">
            <h2 className="section-title">{t("💚 Nos compositions coup de cœur")}</h2>
            <Link to="/composer" className="link">{t("Tout voir →")}</Link>
          </div>
          <div className="home-grid">
            {featured.map((c) => {
              const [p, po] = find(c);
              if (!p || !po) return null;
              return (
                <Link key={`${c.plant_id}-${c.pot_id}`} to={`/c/${p.id}/${po.id}`} className="home-card">
                  <div className="home-card-visual"><CompositionImage combo={c} plant={p} pot={po} height={180} /></div>
                  <strong>{pname(p)}</strong>
                  <span className="muted small">{po.name}</span>
                  <div className="home-card-foot">
                    <span className="price">{money(c.price, data.currency)}</span>
                    {c.label && <span className="tag tag-premium">{t(c.label)}</span>}
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* ------------------------- Comment ça marche ------------------------- */}
      <section className="how">
        <h2 className="section-title">{t("Comment ça marche ?")}</h2>
        <div className="how-grid">
          {STEPS.map(([n, title, text]) => (
            <div key={n} className="how-step">
              <span className="step">{n}</span>
              <strong>{t(title)}</strong>
            </div>
          ))}
        </div>
        <Link to="/composer" className="btn primary">{t("Commencer →")}</Link>
      </section>

      {/* ----------------------------- De saison ----------------------------- */}
      {seasonal.length > 0 && (
        <section>
          <h2 className="section-title">{t('🌸 De saison en {mois}', { mois: MONTHS[month - 1].replace('.', '').toLowerCase() })}</h2>
          <div className="hscroll">
            {seasonal.map((p) => (
              <Link key={p.id} to={`/composer?plant=${p.id}`} className="season-card plain">
                <PlantThumb plant={p} size={110} />
                <strong>{pname(p)}</strong>
                {p.season_note && !isAr() && <span className="muted small">{p.season_note}</span>}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ------------------------------- Packs ------------------------------- */}
      {data?.packs?.length > 0 && (
        <section id="packs">
          <h2 className="section-title">{t("🎁 Packs & idées cadeaux")}</h2>
          <div className="home-grid">
            {data.packs.map((pk) => (
              <Link key={pk.id} to={`/pack/${pk.id}`} className="home-card">
                <div className="home-card-visual">
                  {pk.image_url ? <img src={pk.image_url} alt="" className="compo-photo" style={{ height: 180 }} /> : <PackCollage pack={pk} data={data} height={180} />}
                </div>
                <strong>{pk.name}</strong>
                <span className="muted small">{pk.items.map((i) => i.plant_name).join(' · ')}</span>
                <div className="home-card-foot">
                  <span className="price">{money(pk.price, data.currency)}</span>
                  {pk.separate_price > pk.price && <s className="muted small">{money(pk.separate_price, data.currency)}</s>}
                </div>
              </Link>
            ))}
          </div>
          <p className="muted small">{t("🎁 Emballage cadeau et petite carte personnalisée disponibles au moment de la commande.")}</p>
        </section>
      )}

      {/* ------------------------------ Histoire ------------------------------ */}
      <section className="story">
        <div>
          <h2>Green Carthage💚</h2>
          <p>{t("Des plantes prêtes à poser, rempotées et décorées à la main à Carthage. 🌿")}</p>
        </div>
        <Link to="/dictionnaire" className="story-card plain">
          <span>📖</span>
          <strong>{t("Le dictionnaire des plantes")}</strong>
          <p>{t(plants.length ? 'Plus de 50 plantes et fleurs' : 'Toutes nos plantes')} {t(': arrosage, lumière, toxicité, conseils pour Tunis.')}</p>
          <span className="link">{t("Ouvrir le dictionnaire →")}</span>
        </Link>
      </section>

      {/* --------------------------- Entreprises --------------------------- */}
      <section className="biz-teaser">
        <div>
          <span className="biz-kicker">{t('FIORA Pro')}</span>
          <h2>{t('Un bureau, un café, un restaurant ?')}</h2>
          <p>{t('On installe des plantes adaptées à ton espace et on revient les entretenir chaque mois. Visite et devis gratuits.')}</p>
        </div>
        <Link to="/entreprises" className="btn primary big">{t('🏢 Découvrir l’offre entreprises')}</Link>
      </section>

      {/* ------------------------------- Avis ------------------------------- */}
      <Reviews title={t("⭐ Ils ont adopté une plante FIORA")} limit={6} allowForm={false} />

      {/* ------------------------------ Contact ------------------------------ */}
      <section className="contact">
        <h2>{t("Une question, une idée de cadeau ?")}</h2>
        <p>{t("Écris-moi, je te réponds et je t’aide à choisir la plante qui te correspond.")}</p>
        <div className="row-btns center-row">
          {wa && <a className="btn whatsapp big" href={wa} target="_blank" rel="noreferrer">💬 WhatsApp</a>}
          <a className="btn share-fb big" href={facebook} target="_blank" rel="noreferrer">{t("📘 Notre page Facebook")}</a>
          <a className="btn insta big" href={instagram} target="_blank" rel="noreferrer">📸 Instagram</a>
          <Link to="/composer" className="btn primary big">{t("🪴 Composer ma plante")}</Link>
        </div>
      </section>

      <footer className="home-footer muted small">
        © {new Date().getFullYear()} FIORA — Green Carthage by Elyes · Carthage, Tunisie ·{' '}
        <a href={facebook} target="_blank" rel="noreferrer">Facebook</a> · <a href={instagram} target="_blank" rel="noreferrer">Instagram</a> · <Link to="/entreprises">{t('Entreprises')}</Link> · <Link to="/cadeaux">{t('Cadeaux')}</Link>
      </footer>
    </div>
  );
}
