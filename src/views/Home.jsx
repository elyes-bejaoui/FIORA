'use client';
import { useEffect, useState } from 'react';
import { t, pname, isAr } from '../i18n.js';
import { Link } from '../router.jsx';
import { api } from '../api.js';
import { CompositionImage, PlantThumb } from '../components/PotPreview.jsx';
import Reviews from '../components/Reviews.jsx';
import { SocialIcon } from '../components/icons.jsx';
import { PackCollage } from './ShareView.jsx';
import { money, inSeason, MONTHS } from '../utils.js';

const PROMISES = [
  ['Rempotée et décorée', 'Chaque plante arrive dans son pot en terre cuite, avec terreau de qualité et cailloux ou pierres de mer.'],
  ['Le bon pot, conseillé', 'Choisis ta plante : on te propose le pot qui lui convient (taille, arrosage, style).'],
  ['La fiche d’entretien offerte', 'Lumière, arrosage été / hiver, conseils pour le climat de Tunis : tout est expliqué.'],
];

const STEPS = [
  ['Choisis ta plante', 'Plantes d’intérieur, fleuries, grasses… avec leur niveau d’entretien.'],
  ['Choisis ton pot et sa couleur', 'Terre cuite naturelle, unie ou peinte à la main.'],
  ['On prépare ta composition', 'Rempotage, finition décorative, et on convient ensemble du jour de remise.'],
];

export const FACEBOOK_URL = 'https://www.facebook.com/profile.php?id=61595878661464';
export const INSTAGRAM_URL = 'https://www.instagram.com/fioraa_2026/';

export default function Home() {
  const [data, setData] = useState(null);
  useEffect(() => {
    api.catalog().then(setData).catch(() => setData({ plants: [], pots: [], combos: [], packs: [] }));
  }, []);

  const plants = data?.plants ?? [];
  const pots = data?.pots ?? [];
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
  // Une photo par plante ; la première est affichée en grand
  const shownPhotos = realPhotos.filter((r, i) => realPhotos.findIndex((x) => x.plant.id === r.plant.id) === i).slice(0, 5);
  const month = new Date().getMonth() + 1;
  // Coups de cœur : sans répéter les plantes déjà montrées en photo plus haut
  const featured = (data?.combos ?? []).filter((c) => c.featured && !shownPhotos.some((r) => r.plant.id === c.plant_id)).sort((a, b) => !!b.image_url - !!a.image_url).slice(0, 4);
  const seasonal = plants.filter((p) => inSeason(p, month) && p.stock_qty > 0);
  const facebook = data?.facebook_url || FACEBOOK_URL;
  const instagram = data?.instagram_url || INSTAGRAM_URL;
  const find = (c) => [plants.find((p) => p.id === c.plant_id), pots.find((p) => p.id === c.pot_id)];
  const minPrice = data?.combos?.length ? Math.min(...data.combos.filter((c) => plants.find((p) => p.id === c.plant_id)?.stock_qty > 0).map((c) => c.price)) : null;
  const wa = data?.whatsapp && !data.whatsapp.includes('X') ? `https://wa.me/${data.whatsapp}?text=${encodeURIComponent(t("Bonjour FIORA 🌿, j’aimerais des conseils pour une plante."))}` : null;

  return (
    <div className="home">
      <section className="home-hero">
        <div className="home-hero-text">
          <h1>{t('Des plantes rempotées à la main, à Carthage')}</h1>
          <div>
            <p>{t("Ta plante, ton pot, ta couleur : on rempote et on décore pour toi.")}</p>
            <div className="row-btns">
              <Link to="/composer" className="btn primary big">{t("🪴 Composer ma plante")}</Link>
              <Link to="/boutique" className="btn big">{t('Voir la boutique')}</Link>
            </div>
            {Number.isFinite(minPrice) && <p className="hero-note">{t('Compositions à partir de {prix}', { prix: money(minPrice, data.currency) })}</p>}
          </div>
        </div>
        <img className="home-hero-photo" src="/images/cover.jpg" alt={t('Nos plantes en pot contre un mur blanc, à Carthage')} />
        <div className="frise" aria-hidden="true" />
      </section>

      {/* ------------------------ Vraies photos FIORA ------------------------ */}
      {realPhotos.length > 0 && (
        <section>
          <div className="section-head">
            <h2 className="section-title">{t("📸 Nos vraies plantes, préparées par FIORA")}</h2>
            <Link to="/boutique" className="link">{t("Tout voir →")}</Link>
          </div>
          <div className="real-photos">
            {shownPhotos.map((r) => (
              <Link key={r.key} to={r.to} className="real-photo-card">
                <img src={r.url} alt={pname(r.plant)} loading="lazy" />
                <span className="real-photo-info">
                  <strong>{pname(r.plant)}</strong>
                  {r.plant.stock_qty > 0 ? r.price != null && <span>{money(r.price, data.currency)}</span> : <span className="muted">{t("Sur commande")}</span>}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Ce qui est compris */}
      <section className="promises">
        {PROMISES.map(([title, text]) => (
          <div key={title}>
            <h3>{t(title)}</h3>
            <p>{t(text)}</p>
          </div>
        ))}
      </section>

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
      <section className="how plain-how">
        <h2 className="section-title">{t("Comment ça marche ?")}</h2>
        <ol className="how-list">
          {STEPS.map(([title, text]) => (
            <li key={title}>
              <strong>{t(title)}</strong>
              <p>{t(text)}</p>
            </li>
          ))}
        </ol>
        <Link to="/composer" className="btn primary">{t("Commencer →")}</Link>
      </section>

      {/* ----------------------------- De saison ----------------------------- */}
      {seasonal.length > 0 && (
        <section>
          <h2 className="section-title">{t('🌸 De saison en {mois}', { mois: isAr() ? MONTHS[month - 1] : new Date().toLocaleDateString('fr', { month: 'long' }) })}</h2>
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
                <strong>{t(pk.name)}</strong>
                <span className="muted small">{pk.items.map((i) => i.plant_name).join(', ')}</span>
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
          <h2>Green Carthage</h2>
          <p>{t("Des plantes prêtes à poser, rempotées et décorées à la main à Carthage. 🌿")}</p>
        </div>
        <Link to="/dictionnaire" className="story-card plain">
          <strong>{t("Le dictionnaire des plantes")}</strong>
          <p>{t(plants.length ? 'Plus de 50 plantes et fleurs' : 'Toutes nos plantes')} {t(': arrosage, lumière, toxicité, conseils pour Tunis.')}</p>
          <span className="link">{t("Ouvrir le dictionnaire →")}</span>
        </Link>
      </section>

      {/* --------------------------- Entreprises --------------------------- */}
      <section className="biz-teaser">
        <div>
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
          {wa && <a className="btn primary big social-btn" href={wa} target="_blank" rel="noreferrer"><SocialIcon name="whatsapp" />{t('Écrire sur WhatsApp')}</a>}
          <a className="btn big social-btn" href={facebook} target="_blank" rel="noreferrer"><SocialIcon name="facebook" />Facebook</a>
          <a className="btn big social-btn" href={instagram} target="_blank" rel="noreferrer"><SocialIcon name="instagram" />Instagram</a>
        </div>
      </section>

      <div className="frise" aria-hidden="true" />
      <footer className="home-footer muted small">
        <span>© {new Date().getFullYear()} FIORA, Green Carthage by Elyes. Carthage, Tunisie.</span>
        <a className="social-link" href={facebook} target="_blank" rel="noreferrer"><SocialIcon name="facebook" size={18} />Facebook</a> <a className="social-link" href={instagram} target="_blank" rel="noreferrer"><SocialIcon name="instagram" size={18} />Instagram</a> <Link to="/entreprises">{t('Entreprises')}</Link> <Link to="/cadeaux">{t('Cadeaux')}</Link>
        {/* crédit exigé par la licence de la photo du jardin (page de connexion) */}
        <span>{t('Jardin de Carthage')} : <a href="https://commons.wikimedia.org/wiki/File:Villa_Romaine_de_Carthage(10).jpg" target="_blank" rel="noreferrer">Sinda BF</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.fr" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>, {t('recadrée')}</span>
      </footer>
    </div>
  );
}
