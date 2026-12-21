import { useEffect, useId, useState } from 'react';
import { snapshot, cachedSnapshot } from './snapshot3d.js';
import { potOutline, potPatternURL } from './potShapes.js';

const SCALE = { petit: 0.74, moyen: 0.87, grand: 1 };
const EMOJI_SIZE = { petit: 78, moyen: 98, grand: 116 };
const PHOTO_R = { petit: 50, moyen: 62, grand: 74 };

/** Géométrie de l'aperçu (repère 200 × 240) — utilisée aussi par le générateur de publications. */
export function previewLayout(plant, pot) {
  const s = SCALE[pot?.size] ?? 0.87;
  const rimTop = 232 - 114 * s * potOutline(pot?.shape).h;
  const R = PHOTO_R[plant?.size] ?? 62;
  return { cx: 100, rimTop, R, photoCy: rimTop - R * 0.62, emojiSize: EMOJI_SIZE[plant?.size] ?? 96 };
}

/** Photo réelle d'une plante : la tienne, sinon celle de Wikipédia. */
export const plantPhoto = (p) => p?.image_url || p?.wiki_image || null;

/**
 * Dessin 2D d'un pot (et de la plante en photo), même forme et même décor que la 3D.
 * fit : recadre sur le pot seul (catalogues).
 */
export default function PotPreview({ plant, pot, height = 240, showPlant = true, x, y, width, opacity, fit = false }) {
  const uid = useId().replace(/:/g, '');
  const s = SCALE[pot?.size] ?? 0.87;
  const glazed = pot && pot.category && pot.category !== 'naturel';
  const o = potOutline(pot?.shape);
  const base = 232;
  const kx = 106.7 * s;
  const ky = 114 * s * o.h;
  const cx = 100;
  const P = o.pts.map(([r, yy]) => [r * kx, base - yy * ky]);
  const rimTop = base - ky;
  const rimW = P[P.length - 1][0] * 2;
  const maxR = Math.max(...P.map((p) => p[0]));
  const left = P.map(([r, yy]) => `${(cx - r).toFixed(1)} ${yy.toFixed(1)}`);
  const right = [...P].reverse().map(([r, yy]) => `${(cx + r).toFixed(1)} ${yy.toFixed(1)}`);
  const body = `M${left.join(' L')} L${right.join(' L')} Z`;
  const tex = potPatternURL(pot);
  const photo = plantPhoto(plant);
  const R = PHOTO_R[plant?.size] ?? 62;
  const emojiSize = EMOJI_SIZE[plant?.size] ?? 96;
  const innerR = o.inner * kx;
  const vb = fit && !showPlant ? `${cx - maxR - 14} ${rimTop - 8} ${maxR * 2 + 28} ${base + 10 - rimTop}` : '0 0 200 240';

  return (
    <svg viewBox={vb} height={height} x={x} y={y} width={width} opacity={opacity} role="img" aria-label={`${plant?.name ?? 'Plante'} dans ${pot?.name ?? 'un pot'}`} className="pot-preview">
      <defs>
        <clipPath id={`c${uid}`}><path d={body} /></clipPath>
        <linearGradient id={`shade${uid}`} x1="0" x2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0.34" />
          <stop offset="0.22" stopColor="#000" stopOpacity="0.04" />
          <stop offset="0.36" stopColor="#fff" stopOpacity={glazed ? 0.3 : 0.12} />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.8" stopColor="#000" stopOpacity="0.12" />
          <stop offset="1" stopColor="#000" stopOpacity="0.4" />
        </linearGradient>
        <linearGradient id={`vert${uid}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0.12" />
          <stop offset="0.15" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.16" />
        </linearGradient>
        <radialGradient id={`fade${uid}`}>
          <stop offset="0.62" stopColor="#fff" />
          <stop offset="1" stopColor="#000" />
        </radialGradient>
        <mask id={`m${uid}`}>
          <circle cx={cx} cy={rimTop - R * 0.62} r={R} fill={`url(#fade${uid})`} />
        </mask>
      </defs>

      <ellipse cx={cx} cy={base + 3} rx={P[1][0] * 0.95} ry="5" fill="#000" opacity="0.14" />

      {showPlant && plant && photo && (
        <image href={photo} x={cx - R} y={rimTop - R * 0.62 - R} width={R * 2} height={R * 2} preserveAspectRatio="xMidYMid slice" mask={`url(#m${uid})`} />
      )}
      {showPlant && plant && !photo && (
        <text x={cx} y={rimTop + emojiSize * 0.12} fontSize={emojiSize} textAnchor="middle">{plant.emoji || '🌿'}</text>
      )}
      {showPlant && !plant && <text x={cx} y={rimTop - 26} fontSize="44" textAnchor="middle" fill="#1f3d2b" opacity="0.25">?</text>}

      {/* Anses */}
      {o.handles && [-1, 1].map((sd) => (
        <path key={sd} d={`M${cx + sd * (rimW / 2 - 4)} ${rimTop + ky * 0.12} q${sd * 22} ${ky * 0.08} ${sd * 2} ${ky * 0.32}`} stroke={pot?.color || '#c2673f'} strokeWidth={6 * s} fill="none" strokeLinecap="round" />
      ))}

      {/* Corps du pot : décor + volume */}
      <path d={body} fill={pot?.color || '#c2673f'} />
      {tex && (
        <image href={tex} x={cx - maxR} y={rimTop} width={maxR * 2} height={base - rimTop} preserveAspectRatio="none" clipPath={`url(#c${uid})`} />
      )}
      <path d={body} fill={`url(#shade${uid})`} />
      <path d={body} fill={`url(#vert${uid})`} />
      {glazed && (
        <path d={`M${cx - maxR * 0.55} ${rimTop + ky * 0.12} Q${cx - maxR * 0.62} ${rimTop + ky * 0.5} ${cx - maxR * 0.45} ${base - ky * 0.12}`} stroke="#fff" strokeOpacity="0.35" strokeWidth={4 * s} fill="none" strokeLinecap="round" />
      )}

      {/* Ouverture : terre + cailloux */}
      <ellipse cx={cx} cy={rimTop + 1} rx={rimW / 2} ry={4.5 * s + 1} fill={pot?.color || '#c2673f'} />
      <ellipse cx={cx} cy={rimTop + 1.5} rx={innerR} ry={4 * s} fill="#3d2a1e" />
      {[-0.32, -0.18, -0.04, 0.1, 0.24, 0.34].map((k, i) => (
        <ellipse key={i} cx={cx + k * innerR * 1.9} cy={rimTop + 1 + (i % 2) * 1.2} rx={3 * s} ry={1.7 * s} fill={['#eae3d4', '#cfc6b4', '#f5f1e8'][i % 3]} />
      ))}
    </svg>
  );
}

/** Image de composition : vraie photo si tu l'as prise, sinon l'aperçu ci-dessus. */
export function CompositionImage({ combo, plant, pot, height = 240 }) {
  if (combo?.image_url) {
    return <img src={combo.image_url} alt={`${plant?.name} dans ${pot?.name}`} className="compo-photo" style={{ height }} />;
  }
  return <Compo3DImage plant={plant} pot={pot} height={height} />;
}

/** La composition dessinée en 3D (vraie plante dans le pot), figée en image. */
export function Compo3DImage({ plant, pot, height = 240 }) {
  const w = Math.round(height * 0.86);
  const [url, setUrl] = useState(() => cachedSnapshot(plant, pot, w, height));
  useEffect(() => {
    let on = true;
    const now = cachedSnapshot(plant, pot, w, height);
    setUrl(now);
    if (now === undefined) snapshot(plant, pot, w, height).then((u) => on && setUrl(u));
    return () => { on = false; };
  }, [plant?.id, plant?.flower_color, plant?.habit, pot?.id, pot?.color, pot?.pattern, pot?.shape, pot?.size, w, height]);
  if (url) return <img src={url} alt={`${plant?.name || ''} — ${pot?.name || ''}`} className="compo-3d" style={{ height, width: w }} />;
  // échec de la 3D → dessin 2D ; en attendant → le pot seul
  if (url === null) return <PotPreview plant={plant} pot={pot} height={height} />;
  return (
    <span className="compo-3d loading" style={{ height, width: w }}>
      <PotPreview pot={pot} showPlant={false} height={height} />
    </span>
  );
}

/** Image qui se rabat sur un autre serveur Wikimedia, puis sur l'emoji, si elle ne charge pas. */
function useSafePhoto(plant) {
  const [step, setStep] = useState(0);
  let photo = plantPhoto(plant);
  if (photo && step === 1) photo = photo.replace('://thumb.wikimedia.org/', '://upload.wikimedia.org/');
  if (step >= 2) photo = null;
  const onError = () => setStep((s) => (s === 0 && plantPhoto(plant)?.includes('thumb.wikimedia.org') ? 1 : 2));
  return { photo, onError };
}

/** Vignette d'une plante seule (photo réelle ou emoji). */
export function PlantThumb({ plant, size = 72, className = '' }) {
  const { photo, onError } = useSafePhoto(plant);
  return (
    <span className={`plant-thumb ${className}`} style={{ width: size, height: size, fontSize: size * 0.55 }}>
      {photo ? <img src={photo} alt="" loading="lazy" onError={onError} /> : plant?.emoji || '🌿'}
    </span>
  );
}

/** Grande photo réelle d'une plante (carte du dictionnaire, cadeaux…). */
export function PlantPhoto({ plant, className = '' }) {
  const { photo, onError } = useSafePhoto(plant);
  return (
    <div className={`plant-photo ${photo ? '' : 'empty'} ${className}`}>
      {photo ? <img src={photo} alt={plant?.name || ''} loading="lazy" onError={onError} /> : <span>{plant?.emoji || '🌿'}</span>}
    </div>
  );
}
