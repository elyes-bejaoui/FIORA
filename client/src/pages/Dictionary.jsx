import { useEffect, useMemo, useState } from 'react';
import { t, pname } from '../i18n.js';
import { Link, useSearchParams } from 'react-router-dom';
import { PlantPhoto } from '../components/PotPreview.jsx';
import { isAr } from '../i18n.js';
import { api } from '../api.js';
import { CATEGORIES, SUCC_TYPES, DIFFICULTY, TOXICITY, norm, inSeason } from '../utils.js';
import { useAuth } from '../auth.jsx';


export default function Dictionary() {
  const { isAdmin } = useAuth();
  const [growth, setGrowth] = useState(null); // module croissance (admin)
  const [plants, setPlants] = useState(null);
  const [error, setError] = useState('');
  const [params] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const [open, setOpen] = useState(false); // panneau des filtres sur mobile

  // Filtres cochés : dans un même groupe = « ou », entre les groupes = « et »
  const [sel, setSel] = useState(() => ({
    cat: [],
    succ: SUCC_TYPES[params.get('famille')] ? [params.get('famille')] : [],
    cycle: params.get('annuelles') === '1' ? ['annuelle'] : params.get('vivaces') === '1' ? ['vivace'] : [],
    mult: ['graine', 'bouture', 'rejet'].includes(params.get('multi')) ? [params.get('multi')] : [],
    opt: [],
  }));

  useEffect(() => {
    api.dictionary().then(setPlants).catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    if (isAdmin && !growth) import('../growth.js').then(setGrowth).catch(() => {});
  }, [isAdmin, growth]);

  // Définition des groupes de la colonne de gauche
  const groups = useMemo(() => {
    const g = [
      {
        key: 'cat', title: t('Type de plante'),
        items: Object.entries(CATEGORIES).map(([k, v]) => ({ k, icon: v.icon, label: v.label, test: (p) => p.category === k })),
      },
      {
        key: 'succ', title: t('Plantes grasses : famille'),
        items: Object.entries(SUCC_TYPES).map(([k, v]) => ({ k, icon: v.icon, label: t(v.label), test: (p) => p.category === 'succulente' && p.succ_type === k })),
      },
      {
        key: 'cycle', title: t('Cycle de vie'),
        items: [
          { k: 'vivace', icon: '🌿', label: t('Vivaces'), test: (p) => p.cycle !== 'annuelle' },
          { k: 'annuelle', icon: '🌼', label: t('Annuelles (non vivaces)'), test: (p) => p.cycle === 'annuelle' },
        ],
      },
    ];
    if (isAdmin && growth) {
      g.push({
        key: 'mult', title: t('Multiplication'), admin: true,
        items: Object.entries(MULT_GROUPS).map(([k, v]) => ({ k, icon: v.icon, label: t(v.label), hint: t(v.hint), test: (p) => hasMult(growth, p, k) })),
      });
    }
    const opts = [
      { k: 'easy', icon: '👍', label: t('Faciles'), test: (p) => p.difficulty === 1 },
      { k: 'season', icon: '🌸', label: t('De saison'), test: (p) => inSeason(p) },
      { k: 'shop', icon: '🛒', label: t('Disponibles chez FIORA'), test: (p) => !!p.in_shop },
      { k: 'pet', icon: '🐾', label: t('Sans danger pour animaux'), test: (p) => p.toxicity_level === 'aucune' },
    ];
    if (isAdmin && growth) {
      opts.splice(2, 0, {
        k: 'now', icon: '📅', label: t('À multiplier ce mois-ci'), admin: true,
        // tient compte du mode coché (graine / bouture / rejet)
        test: (p, s) => growth.methodsNow(p).some((m) => !s.mult.length || s.mult.some((k) => MULT_GROUPS[k].types.includes(m.type))),
      });
    }
    // Options : chaque case cochée s'ajoute (« et »)
    g.push({ key: 'opt', title: t('Options'), all: true, items: opts });
    return g;
  }, [isAdmin, growth]);

  // La plante passe-t-elle les filtres ? (on peut ignorer un groupe pour compter)
  const matches = (p, s, skip) => {
    const nq = norm(q);
    if (nq && ![p.name, p.latin_name, p.arabic_name, p.description].some((f) => norm(f).includes(nq))) return false;
    return groups.every((g) => {
      if (g.key === skip) return true;
      const on = g.items.filter((it) => s[g.key].includes(it.k));
      if (!on.length) return true;
      return g.all ? on.every((it) => it.test(p, s)) : on.some((it) => it.test(p, s));
    });
  };

  const list = useMemo(() => (plants ? plants.filter((p) => matches(p, sel)) : []), [plants, sel, q, groups]);

  if (error) return <div className="notice danger">{error}</div>;
  if (!plants) return <div className="loading">{t("Chargement du dictionnaire…")}</div>;

  const toggle = (key, k) =>
    setSel((s) => ({ ...s, [key]: s[key].includes(k) ? s[key].filter((x) => x !== k) : [...s[key], k] }));
  const nActive = Object.values(sel).reduce((n, a) => n + a.length, 0);
  const clear = () => setSel({ cat: [], succ: [], cycle: [], mult: [], opt: [] });
  const active = groups.flatMap((g) => g.items.filter((it) => sel[g.key].includes(it.k)).map((it) => ({ ...it, g: g.key })));

  // Nombre de plantes si on coche aussi cette case
  const countFor = (g, it) => {
    const s = { ...sel, [g.key]: g.all ? [...new Set([...sel[g.key], it.k])] : [it.k] };
    return plants.filter((p) => (g.all ? matches(p, s) : matches(p, sel, g.key) && it.test(p, sel))).length;
  };

  return (
    <div>
      <section className="hero">
        <h1>{t("Dictionnaire des plantes")}</h1>
      </section>

      <div className="dict-layout">
        {open && <div className="filters-backdrop" onClick={() => setOpen(false)} />}
        <aside className={open ? 'dict-filters open' : 'dict-filters'}>
          <div className="filters-top">
            <strong>☰ {t('Filtres')}</strong>
            {nActive > 0 && <button className="link-btn" onClick={clear}>{t('Tout effacer')} ({nActive})</button>}
            <button className="filters-close" onClick={() => setOpen(false)} aria-label={t('Fermer')}>✕</button>
          </div>
          {groups.map((g) => (
            <div key={g.key} className={g.admin ? 'filter-group admin' : 'filter-group'}>
              <h4>{g.title}{g.admin && <span className="badge muted">{t('Admin')}</span>}</h4>
              {g.items.map((it) => {
                const on = sel[g.key].includes(it.k);
                const n = countFor(g, it);
                return (
                  <label key={it.k} className={`filter-item${on ? ' on' : ''}${n === 0 && !on ? ' empty' : ''}${it.admin ? ' admin' : ''}`} title={it.hint || ''}>
                    <input type="checkbox" checked={on} onChange={() => toggle(g.key, it.k)} />
                    <span className="fi-icon">{it.icon}</span>
                    <span className="fi-label">{it.label}</span>
                    <span className="fi-count">{n}</span>
                  </label>
                );
              })}
            </div>
          ))}
          <button className="btn primary filters-apply" onClick={() => setOpen(false)}>
            {t('Voir')} {list.length} {t('plantes')}
          </button>
        </aside>

        <div className="dict-main">
          <div className="search-bar">
            <input type="search" placeholder={t("🔍 Rechercher : jasmin, فل, Aloe, succulente…")} value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="dict-summary">
            <button className="btn filters-open" onClick={() => setOpen(true)}>☰ {t('Filtres')}{nActive > 0 && ` (${nActive})`}</button>
            <span className="muted small"><strong>{list.length}</strong> / {plants.length} {t('plantes')}</span>
            {active.map((it) => (
              <button key={it.g + it.k} className="chip active small-chip" onClick={() => toggle(it.g, it.k)}>
                {it.icon} {it.label} ✕
              </button>
            ))}
          </div>

          <div className="dict-grid">
            {list.map((p) => (
              <Link key={p.id} to={`/dictionnaire/${p.id}`} className="dict-card">
                <PlantPhoto plant={p} className="dict-photo" />
                <div className="dict-info">
                  <strong>{pname(p)}</strong>
                  <em className="muted small">{p.latin_name}</em>
                  {p.arabic_name && <span className="arabic">{isAr() ? p.name : p.arabic_name}</span>}
                  <div className="badges">
                    <span className="badge">{CATEGORIES[p.category]?.icon} {CATEGORIES[p.category]?.label}</span>
                    <span className={`badge diff-${p.difficulty}`}>{DIFFICULTY[p.difficulty]}</span>
                    <span className={`badge ${TOXICITY[p.toxicity_level]?.cls}`}>{TOXICITY[p.toxicity_level]?.label}</span>
                    {p.cycle === 'annuelle'
                      ? <span className="badge annual">{t("🌼 Annuelle")}</span>
                      : <span className="badge perennial">{t("🌿 Vivace")}</span>}
                    {inSeason(p) && <span className="badge ok">{t("🌸 De saison")}</span>}
                    {p.in_shop ? <span className="badge ok">{t("Disponible chez FIORA")}</span> : null}
                  </div>
                  {isAdmin && growth && <GrowthLine g={growth} p={p} mults={sel.mult} />}
                </div>
              </Link>
            ))}
            {list.length === 0 && (
              <p className="muted">
                {t("Aucune plante ne correspond à ta recherche.")}{' '}
                {nActive > 0 && <button className="link-btn" onClick={clear}>{t('Tout effacer')}</button>}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Ligne admin sur la carte : méthode du moment + délai jusqu'à la vente
function GrowthLine({ g, p, mults = [] }) {
  const inGroup = (x) => !mults.length || mults.some((k) => MULT_GROUPS[k].types.includes(x.type));
  const all = (g.growthOf(p) || []).filter(inGroup);
  if (!all.length) return null;
  const now = g.methodsNow(p).filter(inGroup);
  const m = now[0] || all[0];
  const vente = m.stages.find((s) => s[3] === 'vente');
  return (
    <span className={now.length ? 'growth-line now' : 'growth-line'}>
      {g.METHODS[m.type].icon} {t(g.METHODS[m.type].label)}
      {vente && <> {isAr() ? '←' : '→'} {t('vente en')} {days(vente[0])} ({t('{n} cm', { n: String(vente[1]).replace('.', ',') })})</>}
      {now.length > 0 && <strong> · {t('ce mois-ci ✓')}</strong>}
    </span>
  );
}

// Durée lisible dans la langue choisie : 10 j · 6 sem · 8 mois · 2,5 ans
function days(d) {
  if (d === 0) return t('Départ');
  if (d < 21) return t('{n} j', { n: d });
  if (d < 90) return t('{n} sem', { n: Math.round(d / 7) });
  if (d < 730) return t('{n} mois', { n: Math.round(d / 30.4) });
  return t('{n} ans', { n: String(Math.round((d / 365) * 10) / 10).replace('.', ',') });
}

// Groupes de tri par mode de multiplication
const MULT_GROUPS = {
  graine: { icon: '🌰', label: 'Graine', types: ['graine', 'spores'], hint: 'Semis de graines (et spores pour les fougères)' },
  bouture: { icon: '✂️', label: 'Bouture', types: ['bouture', 'feuille', 'marcottage'], hint: 'Bouture de tige, de feuille et marcottage' },
  rejet: { icon: '🌱', label: 'Rejet / division', types: ['rejet', 'division'], hint: 'Rejets, bébés, keikis et division de touffe' },
};
const hasMult = (g, p, k) => (g.growthOf(p) || []).some((m) => MULT_GROUPS[k].types.includes(m.type));
