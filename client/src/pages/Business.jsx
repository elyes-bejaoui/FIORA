import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { isAr, t, pname } from '../i18n.js';
import { PlantPhoto } from '../components/PotPreview.jsx';

// ---------------------------------------------------------------------
// Textes de l'offre : modifie-les librement pour coller à ton service.
// Les prix se règlent dans Coûts → Réglages → Offre entreprises.
// ---------------------------------------------------------------------
const FORMULAS = [
  {
    key: 'essentiel',
    icon: '🌱',
    name: 'Essentiel',
    for: 'Petit bureau, comptoir, accueil · 3 à 8 plantes',
    items: ['Choix des plantes adaptées à ta lumière', 'Installation en pots FIORA', '1 passage d’entretien par mois', 'Arrosage, nettoyage des feuilles, contrôle des maladies'],
  },
  {
    key: 'confort',
    icon: '🪴',
    name: 'Confort',
    popular: true,
    for: 'Café, restaurant, open space · 8 à 20 plantes',
    items: ['Tout l’Essentiel', '2 passages d’entretien par mois', 'Engrais, taille et rempotage inclus', 'Plante abîmée remplacée sans frais'],
  },
  {
    key: 'premium',
    icon: '🌳',
    name: 'Premium',
    for: 'Hôtel, grand restaurant, siège · 20 plantes et plus',
    items: ['Tout le Confort', 'Grandes plantes et pots design (couleurs de ta marque)', 'Fleurs de saison renouvelées chaque trimestre', 'Interlocuteur dédié, passage sur simple appel'],
  },
];

const BENEFITS = [
  ['😊', 'Un lieu plus accueillant', 'Le vert rend un café, une salle d’attente ou un bureau plus chaleureux pour tes clients et ton équipe.'],
  ['🧑‍🌾', 'Zéro souci pour toi', 'On choisit, on installe et on revient entretenir : tu n’as rien à arroser.'],
  ['❄️', 'Des plantes qui tiennent', 'Choisies pour ta lumière, la clim et le climat de Tunis : pas de plantes qui meurent en 3 semaines.'],
  ['🎨', 'À ton image', 'Pots en terre cuite naturelle ou colorée, assortis à ta déco ou aux couleurs de ta marque.'],
];

const STEPS = [
  ['1', 'Visite et conseils', 'On passe voir ton espace (lumière, clim, passage) et on te propose des plantes adaptées.'],
  ['2', 'Devis clair', 'Un prix d’installation et un prix mensuel, sans surprise.'],
  ['3', 'Installation', 'On livre et on installe les plantes rempotées et décorées.'],
  ['4', 'Entretien régulier', 'On revient selon ta formule : tes plantes restent belles toute l’année.'],
];

// Plantes robustes pour les pros (noms exacts du dictionnaire) + pourquoi
const PRO_PLANTS = [
  ['Sansevieria', 'Supporte peu de lumière, la clim et les oublis.'],
  ['Zamioculcas (ZZ)', 'Feuilles brillantes, presque aucun entretien.'],
  ['Pothos', 'Retombe joliment des étagères et des comptoirs.'],
  ['Aglaonema', 'Feuillage coloré, parfait loin des fenêtres.'],
  ['Spathiphyllum', 'Fleurs blanches élégantes, idéal en salle d’attente.'],
  ['Monstera', 'La grande plante déco tendance des cafés.'],
  ['Ficus elastica', 'Grand, chic et facile près d’une baie vitrée.'],
  ['Palmier Areca', 'Ambiance « oasis » pour une entrée lumineuse.'],
  ['Dracaena marginata', 'Silhouette haute et fine pour les coins.'],
  ['Philodendron', 'Pousse bien même dans une pièce moyennement claire.'],
];

const EMPTY = { company: '', business_type: 'cafe', contact_name: '', phone: '', email: '', city: '', space_size: '', plants_count: '', light: '', formula: 'confort', message: '' };

export default function Business() {
  const { user } = useAuth();
  const [info, setInfo] = useState(null);
  const [dict, setDict] = useState([]);
  const [form, setForm] = useState({ ...EMPTY, contact_name: user?.name || '', phone: user?.phone || '', email: user?.email || '', city: user?.city || '' });
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.businessInfo().then(setInfo).catch(() => {});
    api.dictionary().then(setDict).catch(() => {});
  }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const choose = (formula) => {
    setForm((f) => ({ ...f, formula }));
    document.getElementById('devis')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setSending(true);
    try {
      await api.businessRequest(form);
      setDone(true);
      document.getElementById('devis')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  const price = (k) => info?.[`b2b_price_${k}`] || t('Sur devis');
  const wa = info?.whatsapp && !info.whatsapp.includes('X') ? info.whatsapp : null;
  const proPlants = PRO_PLANTS.map(([name, why]) => ({ plant: dict.find((p) => p.name === name), why })).filter((x) => x.plant);

  return (
    <div className="business">
      <section className="biz-hero">
        <span className="biz-kicker">{t('FIORA Pro')}</span>
        <h1>{t('Des plantes vivantes pour ton bureau, ton café ou ton restaurant')}</h1>
        <p>{t('On choisit les plantes, on les installe et on revient les entretenir chaque mois. Toi, tu profites du vert.')}</p>
        {info?.b2b_zone && <p className="biz-zone">📍 {t('Zone')} : {info.b2b_zone}</p>}
        <div className="row-btns">
          <a href="#devis" className="btn primary big">{t('📝 Demander un devis gratuit')}</a>
          {wa && (
            <a className="btn whatsapp big" target="_blank" rel="noreferrer"
              href={`https://wa.me/${wa}?text=${encodeURIComponent(t('Bonjour FIORA 🌿, je voudrais des plantes pour mon établissement.'))}`}>
              💬 WhatsApp
            </a>
          )}
        </div>
      </section>

      <section>
        <div className="biz-benefits">
          {BENEFITS.map(([icon, title, text]) => (
            <div key={title} className="biz-benefit">
              <span>{icon}</span>
              <strong>{t(title)}</strong>
              <p>{t(text)}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="section-title">{t('💼 Nos formules')}</h2>
        <div className="biz-formulas">
          {FORMULAS.map((f) => (
            <div key={f.key} className={`biz-formula ${f.popular ? 'popular' : ''}`}>
              {f.popular && <span className="gift-ribbon">{t('⭐ La plus choisie')}</span>}
              <span className="biz-formula-icon">{f.icon}</span>
              <h3>{t(f.name)}</h3>
              <p className="muted small">{t(f.for)}</p>
              <div className="biz-price">{price(f.key)}</div>
              <ul>{f.items.map((i) => <li key={i}>✓ {t(i)}</li>)}</ul>
              <button className={`btn ${f.popular ? 'primary' : ''} block`} onClick={() => choose(f.key)}>{t('Choisir cette formule')}</button>
            </div>
          ))}
        </div>
        <p className="muted small center">{t('Besoin d’autre chose (événement, location de plantes, vitrine) ? Choisis « Sur mesure » dans le formulaire.')}</p>
      </section>

      <section className="how">
        <h2 className="section-title">{t('Comment ça marche')}</h2>
        <div className="how-grid">
          {STEPS.map(([n, title, text]) => (
            <div key={n} className="how-step">
              <strong>{n}. {t(title)}</strong>
              <p>{t(text)}</p>
            </div>
          ))}
        </div>
      </section>

      {proPlants.length > 0 && (
        <section>
          <h2 className="section-title">{t('🌿 Les plantes qu’on recommande aux pros')}</h2>
          <div className="biz-plants">
            {proPlants.map(({ plant, why }) => (
              <Link key={plant.id} to={`/dictionnaire/${plant.id}`} className="biz-plant plain">
                <PlantPhoto plant={plant} />
                <div>
                  <strong>{pname(plant)}</strong>
                  {!isAr() && <p className="muted small">{why}</p>}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section id="devis" className="biz-form-wrap">
        <h2 className="section-title">{t('📝 Demande de devis gratuit')}</h2>
        {done ? (
          <div className="notice ok">
            <strong>{t('✓ Merci, ta demande est bien reçue !')}</strong>
            <p>{t('On te rappelle sous 24 à 48 h pour organiser une visite gratuite.')}</p>
            <button className="btn" onClick={() => { setDone(false); setForm({ ...EMPTY, contact_name: form.contact_name, phone: form.phone, email: form.email }); }}>{t('Envoyer une autre demande')}</button>
          </div>
        ) : (
          <form className="preview-card form biz-form" onSubmit={submit}>
            <div className="form-grid two">
              <label>{t('Nom de l’établissement *')}<input required value={form.company} onChange={set('company')} placeholder={t('ex. Café des Jasmins')} /></label>
              <label>{t('Type')}
                <select value={form.business_type} onChange={set('business_type')}>
                  {Object.entries(info?.types || { cafe: 'Café / salon de thé', bureau: 'Bureau / open space', restaurant: 'Restaurant', autre: 'Autre' }).map(([k, v]) => <option key={k} value={k}>{t(v)}</option>)}
                </select>
              </label>
              <label>{t('Ton nom *')}<input required value={form.contact_name} onChange={set('contact_name')} /></label>
              <label>{t('Téléphone *')}<input required type="tel" value={form.phone} onChange={set('phone')} placeholder="2X XXX XXX" /></label>
              <label>{t('Email')}<input type="email" value={form.email} onChange={set('email')} /></label>
              <label>{t('Ville / quartier')}<input value={form.city} onChange={set('city')} placeholder={t('ex. La Marsa')} /></label>
              <label>{t('Taille de l’espace')}
                <select value={form.space_size} onChange={set('space_size')}>
                  <option value="">—</option>
                  <option value="moins de 50 m²">{t('moins de 50 m²')}</option>
                  <option value="50 à 150 m²">{t('50 à 150 m²')}</option>
                  <option value="plus de 150 m²">{t('plus de 150 m²')}</option>
                </select>
              </label>
              <label>{t('Nombre de plantes souhaité (environ)')}<input type="number" min="0" value={form.plants_count} onChange={set('plants_count')} /></label>
              <label>{t('Lumière')}
                <select value={form.light} onChange={set('light')}>
                  <option value="">—</option>
                  <option value="très lumineux">{t('Très lumineux (baies vitrées)')}</option>
                  <option value="moyen">{t('Moyen (quelques fenêtres)')}</option>
                  <option value="sombre">{t('Peu de lumière naturelle')}</option>
                  <option value="terrasse">{t('Terrasse / extérieur')}</option>
                </select>
              </label>
              <label>{t('Formule')}
                <select value={form.formula} onChange={set('formula')}>
                  {FORMULAS.map((f) => <option key={f.key} value={f.key}>{t(f.name)}</option>)}
                  <option value="sur_mesure">{t('Sur mesure')}</option>
                </select>
              </label>
            </div>
            <label>{t('Ton projet')}<textarea rows={3} value={form.message} onChange={set('message')} placeholder={t('ex. 6 plantes pour la terrasse et l’entrée, ambiance méditerranéenne')} /></label>
            {error && <p className="notice danger">{error}</p>}
            <button className="btn primary big" disabled={sending}>{sending ? t('Envoi…') : t('Envoyer ma demande')}</button>
            <p className="muted small">{t('Visite et devis gratuits, sans engagement.')}</p>
          </form>
        )}
      </section>
    </div>
  );
}
