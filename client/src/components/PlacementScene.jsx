import { useEffect, useId, useState } from 'react';
import PotPreview from './PotPreview.jsx';
import { isAr, t, pname } from '../i18n.js';

/** Les 5 endroits possibles chez le client. */
export const PLACEMENTS = {
  fenetre_soleil: {
    icon: '☀️',
    label: 'À l’intérieur, contre une fenêtre ensoleillée',
    short: 'Contre une fenêtre ensoleillée',
    desc: 'Sur le rebord ou juste devant une fenêtre qui reçoit du soleil direct (sud ou ouest).',
    avoid: 'Les pièces sombres et le fond de la pièce : elle s’étiole sans soleil.',
  },
  fenetre_lumineuse: {
    icon: '🪟',
    label: 'À l’intérieur, près d’une fenêtre lumineuse',
    short: 'Près d’une fenêtre lumineuse',
    desc: 'À 50 cm – 1 m d’une fenêtre très claire, sans soleil brûlant (un voilage suffit).',
    avoid: 'Le soleil direct de l’après-midi derrière la vitre, la clim et les courants d’air.',
  },
  piece_claire: {
    icon: '🛋️',
    label: 'À l’intérieur, dans une pièce claire',
    short: 'Dans une pièce claire',
    desc: 'Dans une pièce lumineuse, même à 2 – 3 m de la fenêtre. Pas besoin de soleil direct.',
    avoid: 'Le soleil direct et les coins sans aucune lumière naturelle.',
  },
  exterieur_soleil: {
    icon: '🌞',
    label: 'Dehors, en plein soleil',
    short: 'Dehors en plein soleil',
    desc: 'Balcon, terrasse ou jardin avec au moins 5 – 6 h de soleil par jour.',
    avoid: 'L’intérieur et les coins d’ombre : elle fleurit peu ou plus du tout.',
  },
  exterieur_mi_ombre: {
    icon: '⛱️',
    label: 'Dehors, à la mi-ombre',
    short: 'Dehors à la mi-ombre',
    desc: 'Balcon ou terrasse avec le soleil du matin et de l’ombre l’après-midi.',
    avoid: 'Le plein soleil de midi en été, qui brûle les feuilles.',
  },
};

const DEFAULT_SIZES = { petit: [20, 40, 30], moyen: [35, 80, 50], grand: [70, 180, 90] };

/** Emplacement conseillé : celui de la fiche, sinon deviné à partir de la lumière. */
export function placementOf(plant) {
  if (plant?.placement && PLACEMENTS[plant.placement]) {
    return { key: plant.placement, alt: PLACEMENTS[plant.placement_alt] ? plant.placement_alt : null };
  }
  const l = (plant?.light || '').toLowerCase();
  const cat = plant?.category;
  if (/indirect|filtr|sans soleil|pas de soleil|jamais de soleil/.test(l)) return { key: 'fenetre_lumineuse', alt: null };
  if (/mi-ombre/.test(l) && !/soleil/.test(l.replace('mi-ombre', ''))) {
    return { key: cat === 'interieur' ? 'piece_claire' : 'exterieur_mi_ombre', alt: null };
  }
  if (cat === 'succulente') return { key: 'fenetre_soleil', alt: 'exterieur_soleil' };
  if (/soleil/.test(l)) return cat === 'interieur' ? { key: 'fenetre_soleil', alt: null } : { key: 'exterieur_soleil', alt: null };
  return { key: cat === 'interieur' ? 'fenetre_lumineuse' : 'exterieur_soleil', alt: null };
}

/** Tailles en cm : maintenant (avec le pot) et adulte. */
export function plantSizes(plant, pot) {
  const [db, da, dw] = DEFAULT_SIZES[plant?.size] || DEFAULT_SIZES.moyen;
  const buy = plant?.height_buy || db;
  const adult = plant?.height_adult || da;
  const adultW = plant?.width_adult || dw;
  const potD = pot?.diameter_cm || { petit: 12, moyen: 16, grand: 22 }[pot?.size] || 15;
  const potH = Math.round(potD * 0.9);
  const nowH = Math.round(buy + potH * 0.85);
  const nowW = Math.max(potD, Math.min(adultW, Math.round(buy * 0.8)));
  return { buy, adult, adultW, potD, potH, nowH, nowW, adultH: Math.round(adult + potH * 0.85) };
}

// Repère de la scène : 800 × 340, environ 1 px = 1 cm.
const FLOOR = 306;
const SILL = 204;
const SPOTS = {
  piece_claire: { x: 86, base: FLOOR },
  fenetre_lumineuse: { x: 340, base: FLOOR },
  fenetre_soleil: { x: 466, base: SILL },
  exterieur_mi_ombre: { x: 628, base: FLOOR },
  exterieur_soleil: { x: 738, base: FLOOR },
};

function spotFor(key, heightPx) {
  const s = SPOTS[key];
  // Une grande plante ne tient pas sur le rebord : on la pose au sol, sous la fenêtre.
  if (key === 'fenetre_soleil' && heightPx > 110) return { x: 466, base: FLOOR };
  return s;
}

function Composition({ plant, pot, spot, h, ghost }) {
  const w = (h * 200) / 240;
  return (
    <PotPreview
      plant={plant}
      pot={pot}
      x={spot.x - w / 2}
      y={spot.base - (h * 232) / 240}
      width={w}
      height={h}
      opacity={ghost ? 0.38 : 1}
    />
  );
}

function Pill({ x, y, text, color, dashed }) {
  const w = Math.max(56, text.length * 6.6 + 18);
  return (
    <g>
      <rect x={x - w / 2} y={y - 13} width={w} height={22} rx={11} fill={dashed ? '#fffdf8' : color}
        stroke={color} strokeWidth="1.5" strokeDasharray={dashed ? '4 3' : undefined} />
      <text x={x} y={y + 2.5} textAnchor="middle" fontSize="11.5" fontWeight="700" fill={dashed ? color : '#fff'}
        fontFamily="Inter, Tajawal, sans-serif">{text}</text>
    </g>
  );
}

function Dimension({ x1, x2, y, label }) {
  const a = Math.min(x1, x2);
  const b = Math.max(x1, x2);
  return (
    <g stroke="#2f5d40" fill="#2f5d40">
      <line x1={a} y1={y} x2={b} y2={y} strokeWidth="1.4" />
      <path d={`M${a} ${y} l7 -4 v8 z M${b} ${y} l-7 -4 v8 z`} stroke="none" />
      <text x={(a + b) / 2} y={y - 6} textAnchor="middle" fontSize="11" fontWeight="600" stroke="none"
        fontFamily="Inter, Tajawal, sans-serif">{label}</text>
    </g>
  );
}

/** Dessin d'une maison avec balcon : l'endroit conseillé pour la plante est mis en évidence. */
export function PlacementDrawing({ plant, pot, sizes, place }) {
  const uid = useId().replace(/:/g, '');
  const sunny = place.key === 'fenetre_soleil';
  const curtain = place.key === 'fenetre_lumineuse';
  const h = Math.max(62, Math.min(175, sizes.nowH * 1.4)); // légèrement agrandie pour bien la voir
  const main = spotFor(place.key, h);
  const alt = place.alt ? spotFor(place.alt, h) : null;
  const top = main.base - h;
  const halfW = (h * 200) / 240 / 2;
  const rulerRight = main.x + halfW + 70 < 800;
  const rulerX = rulerRight ? main.x + halfW + 6 : main.x - halfW - 6;

  // Sur téléphone, on zoome sur la partie utile du dessin (endroit conseillé + autre endroit).
  const [narrow, setNarrow] = useState(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 600px)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 600px)');
    const on = () => setNarrow(mq.matches);
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, []);
  let vx = 0;
  let vw = 800;
  if (narrow) {
    const xs = [main.x, alt?.x, ['fenetre_lumineuse', 'piece_claire'].includes(place.key) ? 410 : null].filter((v) => v != null);
    let a = Math.max(0, Math.min(...xs) - 130);
    let b = Math.min(800, Math.max(...xs) + 130);
    if (b - a < 440) { const m = (a + b) / 2; a = Math.max(0, Math.min(360, m - 220)); b = a + 440; }
    vx = a;
    vw = b - a;
  }

  return (
    <svg viewBox={`${vx} 0 ${vw} 340`} className="placement-svg" role="img"
      aria-label={`${t(PLACEMENTS[place.key].label)} — ${pname(plant)}`}>
      <defs>
        <linearGradient id={`sky${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#bfe0f4" />
          <stop offset="1" stopColor="#e9f5fb" />
        </linearGradient>
        <linearGradient id={`beam${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe39a" stopOpacity={sunny ? 0.75 : 0.45} />
          <stop offset="1" stopColor="#ffe39a" stopOpacity="0" />
        </linearGradient>
        <pattern id={`awn${uid}`} width="20" height="20" patternUnits="userSpaceOnUse">
          <rect width="20" height="20" fill="#fffdf8" />
          <rect width="10" height="20" fill="#c2673f" />
        </pattern>
      </defs>

      {/* ---------- Intérieur ---------- */}
      <rect x="0" y="0" width="560" height="272" fill="#f4ecdd" />
      <rect x="0" y="272" width="560" height="68" fill="#dcbf97" />
      {[0, 1, 2, 3].map((i) => <line key={i} x1="0" y1={284 + i * 16} x2="560" y2={284 + i * 16} stroke="#c9a77c" strokeWidth="1" />)}
      <rect x="0" y="266" width="560" height="7" fill="#e6d6bd" />
      <text x="16" y="24" fontSize="13" fontWeight="700" fill="#6d746c" fontFamily="Inter, Tajawal, sans-serif">{t('Intérieur')}</text>

      {/* Canapé + cadre pour l'échelle */}
      <g opacity="0.9">
        <rect x="160" y="226" width="150" height="48" rx="10" fill="#9fb3a3" />
        <rect x="170" y="206" width="130" height="34" rx="10" fill="#b4c5b7" />
        <rect x="150" y="222" width="22" height="52" rx="8" fill="#8ea493" />
        <rect x="298" y="222" width="22" height="52" rx="8" fill="#8ea493" />
        <rect x="168" y="274" width="6" height="12" fill="#6f5a45" />
        <rect x="296" y="274" width="6" height="12" fill="#6f5a45" />
        <rect x="200" y="96" width="70" height="52" rx="3" fill="#fffdf8" stroke="#c9b597" strokeWidth="3" />
        <path d="M206 140 L226 116 L240 130 L250 120 L264 140 Z" fill="#c9d8c6" />
      </g>

      {/* Fenêtre */}
      <polygon points={`402,${SILL} 528,${SILL} 500,340 330,340`} fill={`url(#beam${uid})`} />
      <rect x="396" y="40" width="138" height="164" rx="4" fill="#f9f4ea" />
      <rect x="404" y="48" width="122" height="150" fill={`url(#sky${uid})`} />
      {sunny && <circle cx="500" cy="74" r="14" fill="#ffd166" />}
      <rect x="463" y="48" width="4" height="150" fill="#f9f4ea" />
      <rect x="404" y="120" width="122" height="4" fill="#f9f4ea" />
      {curtain && <path d="M404 48 h40 q-8 75 4 150 h-44 Z M526 48 h-34 q8 75 -4 150 h38 Z" fill="#ffffff" opacity="0.75" />}
      <rect x="390" y={SILL} width="150" height="8" rx="2" fill="#e6d6bd" />

      {/* ---------- Mur / porte-fenêtre ---------- */}
      <rect x="560" y="0" width="16" height="340" fill="#b9a687" />

      {/* ---------- Balcon ---------- */}
      <rect x="576" y="0" width="224" height="272" fill={`url(#sky${uid})`} />
      <g stroke="#ffd166" strokeWidth="3" strokeLinecap="round">
        {Array.from({ length: 8 }).map((_, i) => {
          const a = (i * Math.PI) / 4;
          return <line key={i} x1={762 + Math.cos(a) * 24} y1={46 + Math.sin(a) * 24} x2={762 + Math.cos(a) * 33} y2={46 + Math.sin(a) * 33} />;
        })}
      </g>
      <circle cx="762" cy="46" r="18" fill="#ffd166" />
      <text x="590" y="24" fontSize="13" fontWeight="700" fill="#4b6b7a" fontFamily="Inter, Tajawal, sans-serif">{t('Balcon / terrasse')}</text>
      <rect x="576" y="272" width="224" height="68" fill="#e3d3c0" />
      {[0, 1, 2, 3, 4, 5].map((i) => <line key={i} x1={576 + i * 40} y1="272" x2={576 + i * 40} y2="340" stroke="#cdb9a2" />)}
      {/* Store (zone d'ombre) */}
      <polygon points="576,96 690,96 690,340 576,340" fill="#1d2a21" opacity="0.08" />
      <path d="M576 70 L694 82 L694 96 L576 96 Z" fill={`url(#awn${uid})`} />
      <line x1="694" y1="96" x2="694" y2="104" stroke="#8a6a4a" strokeWidth="2" />
      {/* Garde-corps */}
      <rect x="576" y="200" width="224" height="5" fill="#5a6b62" />
      {Array.from({ length: 12 }).map((_, i) => <rect key={i} x={586 + i * 18} y="205" width="3" height="67" fill="#5a6b62" />)}

      {/* ---------- Plantes ---------- */}
      {alt && (
        <g>
          <ellipse cx={alt.x} cy={alt.base + 2} rx="34" ry="7" fill="none" stroke="#2f5d40" strokeWidth="1.5" strokeDasharray="5 4" />
          <Composition plant={plant} pot={pot} spot={alt} h={h} ghost />
          <Pill x={alt.x} y={alt.base - h - 14} text={t('Possible aussi')} color="#2f5d40" dashed />
        </g>
      )}

      <ellipse cx={main.x} cy={main.base + 2} rx="40" ry="9" fill="#8fbe78" opacity="0.45" />
      <ellipse cx={main.x} cy={main.base + 2} rx="40" ry="9" fill="none" stroke="#2f7d4f" strokeWidth="2">
        <animate attributeName="rx" values="36;46;36" dur="2.2s" repeatCount="indefinite" />
        <animate attributeName="ry" values="8;11;8" dur="2.2s" repeatCount="indefinite" />
      </ellipse>
      <Composition plant={plant} pot={pot} spot={main} h={h} />

      {/* Règle de hauteur */}
      <g stroke="#1f3d2b" strokeWidth="1.4">
        <line x1={rulerX} y1={top} x2={rulerX} y2={main.base} />
        <line x1={rulerX - 4} y1={top} x2={rulerX + 4} y2={top} />
        <line x1={rulerX - 4} y1={main.base} x2={rulerX + 4} y2={main.base} />
      </g>
      <text x={rulerRight ? rulerX + 6 : rulerX - 6} y={(top + main.base) / 2 + 4} textAnchor={rulerRight ? 'start' : 'end'} fontSize="11.5" fontWeight="700" fill="#1f3d2b"
        fontFamily="Inter, Tajawal, sans-serif">≈ {sizes.nowH} cm</text>

      <Pill x={main.x} y={top - 16} text={`✓ ${t('Ici')}`} color="#2f7d4f" />

      {place.key === 'fenetre_lumineuse' && <Dimension x1={main.x} x2={402} y={330} label={t('50 cm – 1 m')} />}
      {place.key === 'piece_claire' && <Dimension x1={main.x} x2={402} y={330} label={t('2 – 3 m de la fenêtre')} />}
    </svg>
  );
}

/** Bloc complet : dessin + explications + tailles. */
export default function PlacementScene({ plant, pot, compact = false }) {
  if (!plant) return null;
  const place = placementOf(plant);
  const P = PLACEMENTS[place.key];
  const sizes = plantSizes(plant, pot);
  const space = Math.max(sizes.nowW + 10, Math.round(sizes.adultW * 0.8));

  return (
    <section className={`placement ${compact ? 'compact' : ''}`} id="placement">
      <h2 className="section-title">{t('📍 Où placer {plante} chez toi', { plante: pname(plant) })}</h2>
      <div className="placement-grid">
        <div className="placement-visual">
          <PlacementDrawing plant={plant} pot={pot} sizes={sizes} place={place} />
        </div>
        <div className="placement-info">
          <div className="placement-main">
            <span className="placement-icon">{P.icon}</span>
            <div>
              <strong>{t(P.label)}</strong>
              <p>{!isAr() && plant.placement_note ? plant.placement_note : t(P.desc)}</p>
            </div>
          </div>
          {place.alt && (
            <p className="small">
              <span className="tag">{t('Possible aussi')}</span> {PLACEMENTS[place.alt].icon} {t(PLACEMENTS[place.alt].short)}
            </p>
          )}
          <h4>{t('📏 Sa taille à cet endroit')}</h4>
          <ul className="size-list">
            {pot ? (
              <li>{t('Avec ce pot ({d} cm) : environ {h} cm de haut et {w} cm de large.', { d: sizes.potD, h: sizes.nowH, w: sizes.nowW })}</li>
            ) : (
              <li>{t('À l’achat : environ {h} cm de haut (sans le pot).', { h: sizes.buy })}</li>
            )}
            <li>{t('Une fois adulte : jusqu’à {h} cm de haut et {w} cm de large.', { h: pot ? sizes.adultH : sizes.adult, w: sizes.adultW })}</li>
            <li>{t('Espace à prévoir : environ {s} cm de large.', { s: space })}</li>
          </ul>
          <p className="placement-avoid">🚫 <strong>{t('À éviter')} :</strong> {t(P.avoid)}</p>
        </div>
      </div>
    </section>
  );
}
