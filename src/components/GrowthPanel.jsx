// =====================================================================
// Croissance & multiplication — panneau réservé à l'administrateur
// (affiché dans la fiche du dictionnaire quand l'admin est connecté)
// =====================================================================
import { useState } from 'react';
import { METHODS, growthOf, fmtDays, fmtCm } from '../growth.js';
import { MONTHS } from '../utils.js';

// Silhouettes particulières
const ROSETTE = new Set(['Echeveria', 'Aloe barbadensis', 'Agave americana', 'Haworthiopsis attenuata']);
const COLUMN = new Set(['Cactaceae']);

const MONTHS_LONG = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

// Coupe un texte en lignes courtes pour le SVG
function wrap(text, max = 15, lines = 3) {
  const out = [];
  let cur = '';
  for (const w of text.split(' ')) {
    if ((cur + ' ' + w).trim().length > max && cur) {
      out.push(cur);
      cur = w;
    } else cur = (cur + ' ' + w).trim();
  }
  if (cur) out.push(cur);
  if (out.length > lines) {
    const kept = out.slice(0, lines);
    kept[lines - 1] = kept[lines - 1].replace(/.{0,2}$/, '…');
    return kept;
  }
  return out;
}

// Échelle « propre » pour la règle en cm
function niceScale(max) {
  const steps = [0.5, 1, 2, 5, 10, 20, 25, 50, 100];
  const step = steps.find((s) => max / s <= 6) || 100;
  const top = Math.max(step, Math.ceil(max / step) * step);
  const ticks = [];
  for (let v = 0; v <= top + 1e-9; v += step) ticks.push(Math.round(v * 10) / 10);
  return { top, ticks };
}

// Dessin d'une plante à une hauteur donnée
function PlantDrawing({ x, ground, h, cm, idx, flag, type, succulent, shape }) {
  const leaf = succulent ? '#7fae8c' : '#5f9a4e';
  const leaf2 = succulent ? '#93bf9c' : '#79b464';
  const roots = idx > 0 && !(type === 'graine' && cm === 0) && !(type === 'spores' && cm === 0);
  const rootLen = Math.min(16, 5 + idx * 2.5);

  // Graine / spore / bulbille dans la terre
  if (cm === 0) {
    return (
      <g>
        {type === 'spores' ? (
          [-6, -2, 2, 6].map((d) => <circle key={d} cx={x + d} cy={ground + 6 + (d % 4)} r="1.3" fill="#6b4a2b" />)
        ) : (
          <ellipse cx={x} cy={ground + 6} rx="5" ry="3.2" fill="#8a5a33" stroke="#5c3a1e" strokeWidth="0.8" />
        )}
        <text x={x} y={ground - 6} textAnchor="middle" fontSize="10" fill="#8a7a63">{type === 'spores' ? 'spores' : 'graine'}</text>
      </g>
    );
  }

  const hp = Math.max(h, 7);
  const top = ground - hp;
  const sw = Math.min(5, 1.4 + hp / 60);

  // Toute petite pousse : 2 cotylédons
  if (hp < 14) {
    return (
      <g>
        {roots && <path d={`M${x} ${ground} l-3 ${rootLen * 0.6} M${x} ${ground} l3 ${rootLen * 0.7} M${x} ${ground} l0 ${rootLen * 0.5}`} stroke="#b08a63" strokeWidth="0.9" fill="none" />}
        <line x1={x} y1={ground} x2={x} y2={top} stroke="#3e7a3a" strokeWidth="1.6" />
        <ellipse cx={x - 4} cy={top} rx="4" ry="2" fill={leaf2} transform={`rotate(-25 ${x - 4} ${top})`} />
        <ellipse cx={x + 4} cy={top} rx="4" ry="2" fill={leaf2} transform={`rotate(25 ${x + 4} ${top})`} />
      </g>
    );
  }

  const rootsEl = roots && (
    <path d={`M${x} ${ground} q-6 ${rootLen * 0.5} -9 ${rootLen} M${x} ${ground} q5 ${rootLen * 0.5} 8 ${rootLen * 0.9} M${x} ${ground} l1 ${rootLen * 1.1}`} stroke="#b08a63" strokeWidth="1" fill="none" />
  );
  const flower = (fx, fy) => (
    <g>
      {[0, 72, 144, 216, 288].map((a) => (
        <circle key={a} cx={fx + Math.cos((a * Math.PI) / 180) * 5} cy={fy + Math.sin((a * Math.PI) / 180) * 5} r="4.2" fill="#e0679a" stroke="#b8467a" strokeWidth="0.5" />
      ))}
      <circle cx={fx} cy={fy} r="3" fill="#f2c94c" />
    </g>
  );

  // Rosette (echeveria, aloe, agave…) : feuilles en éventail depuis la base
  if (shape === 'rosette') {
    const rh = flag === 'fleur' ? hp * 0.6 : hp;
    const angles = [-72, -48, -24, 0, 24, 48, 72];
    return (
      <g>
        {rootsEl}
        {flag === 'fleur' && <line x1={x} y1={ground - rh * 0.5} x2={x + 6} y2={ground - hp + 4} stroke="#3e7a3a" strokeWidth="1.5" />}
        {angles.map((a, k) => {
          const r = (a * Math.PI) / 180;
          const len = a === 0 ? rh : Math.min(rh * (0.9 - Math.abs(a) / 400), 30 + rh * 0.25);
          const cx = x + Math.sin(r) * len * 0.5;
          const cy = ground - Math.cos(r) * len * 0.5;
          return <ellipse key={k} cx={cx} cy={cy} rx={Math.min(9, Math.max(2.5, len * 0.17))} ry={len * 0.5} fill={k % 2 ? leaf : leaf2} stroke="#3e6b35" strokeWidth="0.5" transform={`rotate(${a} ${cx} ${cy})`} />;
        })}
        {flag === 'fleur' && flower(x + 6, ground - hp + 2)}
      </g>
    );
  }

  // Cactus en colonne
  if (shape === 'column') {
    const w = Math.min(44, Math.max(5, hp * 0.45));
    return (
      <g>
        {rootsEl}
        <rect x={x - w / 2} y={ground - hp} width={w} height={hp} rx={w / 2} fill="#6a9f62" stroke="#3e6b35" strokeWidth="0.8" />
        {[-0.2, 0.2].map((d) => <line key={d} x1={x + d * w} y1={ground - hp + 4} x2={x + d * w} y2={ground - 2} stroke="#4f8148" strokeWidth="0.8" />)}
        {flag === 'fleur' && flower(x, ground - hp - 2)}
      </g>
    );
  }

  const n = Math.max(2, Math.min(8, Math.round(hp / 18)));
  const rx = Math.min(16, 5 + hp / 14);
  const ry = rx * (succulent ? 0.55 : 0.42);
  const leaves = [];
  for (let k = 1; k <= n; k++) {
    const yy = ground - hp * (k / (n + 0.5));
    const side = k % 2 ? -1 : 1;
    const cx = x + side * rx * 0.85;
    leaves.push(
      <ellipse key={k} cx={cx} cy={yy} rx={rx} ry={ry} fill={k % 2 ? leaf : leaf2} stroke="#3e6b35" strokeWidth="0.5" transform={`rotate(${side * -28} ${cx} ${yy})`} />
    );
  }

  return (
    <g>
      {roots && (
        <path
          d={`M${x} ${ground} q-6 ${rootLen * 0.5} -9 ${rootLen} M${x} ${ground} q5 ${rootLen * 0.5} 8 ${rootLen * 0.9} M${x} ${ground} l1 ${rootLen * 1.1} M${x} ${ground} q-2 ${rootLen * 0.4} -4 ${rootLen * 0.8}`}
          stroke="#b08a63" strokeWidth="1" fill="none"
        />
      )}
      <line x1={x} y1={ground} x2={x} y2={top} stroke="#3e7a3a" strokeWidth={sw} strokeLinecap="round" />
      {leaves}
      {flag === 'fleur' ? (
        <g>
          {[0, 72, 144, 216, 288].map((a) => (
            <circle key={a} cx={x + Math.cos((a * Math.PI) / 180) * 5} cy={top - 3 + Math.sin((a * Math.PI) / 180) * 5} r="4.2" fill="#e0679a" stroke="#b8467a" strokeWidth="0.5" />
          ))}
          <circle cx={x} cy={top - 3} r="3" fill="#f2c94c" />
        </g>
      ) : (
        <ellipse cx={x} cy={top - 2} rx="3" ry="5" fill={leaf2} />
      )}
    </g>
  );
}

function GrowthChart({ stages, type, succulent, shape }) {
  const n = stages.length;
  const colW = 118;
  const left = 50;
  const W = left + n * colW + 10;
  const top = 34;
  const plotH = 210;
  const ground = top + plotH;
  const H = ground + 96;
  const maxCm = Math.max(...stages.map((s) => s[1]), 1);
  const { top: topCm, ticks } = niceScale(maxCm);
  const y = (cm) => ground - (cm / topCm) * plotH;
  const xs = stages.map((_, i) => left + colW * (i + 0.5));

  return (
    <div className="growth-chart-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="growth-chart" role="img" aria-label="Taille de la plante à chaque période">
        {/* Règle et quadrillage */}
        {ticks.map((t) => (
          <g key={t}>
            <line x1={left - 6} x2={W - 6} y1={y(t)} y2={y(t)} stroke="#e6dfd1" strokeDasharray={t === 0 ? '' : '3 4'} />
            <text x={left - 10} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#6d746c">{fmtCm(t)}</text>
          </g>
        ))}
        <line x1={left - 6} x2={left - 6} y1={top - 8} y2={ground} stroke="#6d746c" strokeWidth="1.2" />
        <text x={left - 6} y={top - 16} textAnchor="middle" fontSize="11" fontWeight="700" fill="#1f3d2b">cm</text>

        {/* Terre */}
        <rect x={left - 6} y={ground} width={W - left} height="22" fill="#e9dccb" />
        <rect x={left - 6} y={ground} width={W - left} height="3" fill="#c9b08f" />

        {/* Fond des colonnes repères */}
        {stages.map((s, i) =>
          s[3] ? (
            <rect key={'bg' + i} x={xs[i] - colW / 2 + 4} y={top - 26} width={colW - 8} height={plotH + 26} rx="10"
              fill={s[3] === 'vente' ? 'rgba(47,125,79,0.08)' : 'rgba(224,103,154,0.08)'} />
          ) : null
        )}

        {/* Courbe de croissance */}
        <polyline points={stages.map((s, i) => `${xs[i]},${y(s[1])}`).join(' ')} fill="none" stroke="#c2673f" strokeWidth="1.5" strokeDasharray="5 4" opacity="0.8" />

        {stages.map((s, i) => {
          const [d, cm, label, flag] = s;
          const h = (cm / topCm) * plotH;
          return (
            <g key={i}>
              <PlantDrawing x={xs[i]} ground={ground} h={h} cm={cm} idx={i} flag={flag} type={type} succulent={succulent} shape={shape} />
              <circle cx={xs[i]} cy={y(cm)} r="3" fill="#c2673f" />
              {cm > 0 && <text x={xs[i] + 8} y={Math.max(top + 8, y(cm) - 8)} fontSize="12" fontWeight="700" fill="#1f3d2b">{fmtCm(cm)}</text>}
              {flag && (
                <g>
                  <rect x={xs[i] - 34} y={top - 24} width="68" height="17" rx="8.5" fill={flag === 'vente' ? '#2f7d4f' : '#c2467a'} />
                  <text x={xs[i]} y={top - 12} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#fff">{flag === 'vente' ? '💰 Vente' : '🌸 Fleurs'}</text>
                </g>
              )}
              <text x={xs[i]} y={ground + 38} textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#c2673f">{fmtDays(d)}</text>
              {wrap(label).map((ln, k) => (
                <text key={k} x={xs[i]} y={ground + 54 + k * 13} textAnchor="middle" fontSize="10.5" fill="#1d2a21">{ln}</text>
              ))}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function nextMonth(months, now) {
  for (let k = 1; k <= 12; k++) {
    const m = ((now - 1 + k) % 12) + 1;
    if (months.includes(m)) return m;
  }
  return null;
}

export default function GrowthPanel({ plant }) {
  const methods = growthOf(plant);
  const [sel, setSel] = useState(0);
  const [adult, setAdult] = useState(true);

  if (!methods) {
    return (
      <section className="care-card wide growth" dir="ltr" lang="fr">
        <h3>🌱 Croissance & multiplication <span className="badge muted">Admin</span></h3>
        <p className="muted small">Pas encore de données de croissance pour cette plante.</p>
      </section>
    );
  }

  const m = methods[Math.min(sel, methods.length - 1)];
  const meta = METHODS[m.type];
  const now = new Date().getMonth() + 1;
  const okNow = m.months.includes(now);
  const next = okNow ? null : nextMonth(m.months, now);
  const vente = m.stages.find((s) => s[3] === 'vente');
  const fleur = m.stages.find((s) => s[3] === 'fleur');
  const lastKey = Math.max(...m.stages.map((s, i) => (s[3] ? i : 0)));
  const shown = adult ? m.stages : m.stages.slice(0, lastKey + 1);

  // Si on commence aujourd'hui (ou au prochain bon mois) : date de vente prévue
  const start = new Date();
  if (!okNow && next) {
    start.setMonth(next - 1 + (next < now ? 12 : 0), 1);
  }
  const sell = vente ? new Date(start.getTime() + vente[0] * 86400000) : null;
  const fmtDate = (dt) => `${MONTHS_LONG[dt.getMonth()]} ${dt.getFullYear()}`;

  return (
    <section className="care-card wide growth" dir="ltr" lang="fr">
      <div className="growth-head">
        <h3>🌱 Croissance & multiplication <span className="badge muted">Admin</span></h3>
        <label className="toggle small no-print">
          <input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} /> Afficher jusqu’au stade adulte
        </label>
      </div>

      {methods.length > 1 && (
        <div className="chips no-print">
          {methods.map((x, i) => (
            <button key={i} className={i === sel ? 'chip active' : 'chip'} onClick={() => setSel(i)}>
              {METHODS[x.type].icon} {METHODS[x.type].label}
            </button>
          ))}
        </div>
      )}

      <h4 className="growth-method">{meta.icon} {meta.label}</h4>

      <div className="growth-facts">
        <div className={okNow ? 'fact ok' : 'fact'}>
          <span>📅 Période idéale</span>
          <strong>{okNow ? 'C’est le bon moment !' : next ? `Prochain bon mois : ${MONTHS_LONG[next - 1]}` : '—'}</strong>
        </div>
        <div className="fact"><span>⏱️ Démarrage</span><strong>{m.start}</strong></div>
        {vente && <div className="fact sell"><span>💰 Belle plante (vente)</span><strong>{fmtDays(vente[0])} · {fmtCm(vente[1])}</strong></div>}
        {fleur && <div className="fact flower"><span>🌸 1re floraison</span><strong>{fmtDays(fleur[0])} · {fmtCm(fleur[1])}</strong></div>}
        {sell && <div className="fact"><span>🗓️ {okNow ? 'Si tu commences aujourd’hui' : `Si tu commences en ${MONTHS_LONG[next - 1]}`}</span><strong>Prête à vendre vers {fmtDate(sell)}</strong></div>}
      </div>

      <div className="months">
        {MONTHS.map((mo, i) => (
          <span key={i} className={`month ${m.months.includes(i + 1) ? 'on' : ''} ${i + 1 === now ? 'now' : ''}`}>{mo}</span>
        ))}
      </div>
      <p className="muted small growth-legend">En vert : mois idéaux pour {m.type === 'graine' ? 'semer' : m.type === 'division' ? 'diviser' : m.type === 'rejet' ? 'séparer les rejets' : m.type === 'marcottage' ? 'marcotter' : m.type === 'spores' ? 'semer les spores' : 'bouturer'} (climat de Tunis) · encadré : mois actuel.</p>

      <GrowthChart stages={shown} type={m.type} succulent={plant.category === 'succulente'}
        shape={ROSETTE.has(plant.latin_name) ? 'rosette' : COLUMN.has(plant.latin_name) ? 'column' : null} />

      <table className="growth-table">
        <thead>
          <tr><th>Période</th><th>Âge</th><th>Taille</th><th>Stade</th></tr>
        </thead>
        <tbody>
          {m.stages.map(([d, cm, label, flag], i) => (
            <tr key={i} className={flag ? `row-${flag}` : ''}>
              <td>{i + 1}</td>
              <td><strong>{fmtDays(d)}</strong>{d > 0 && <span className="muted small"> ({d} j)</span>}</td>
              <td><strong>{fmtCm(cm)}</strong></td>
              <td>{label}{flag === 'vente' && ' 💰'}{flag === 'fleur' && ' 🌸'}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {m.note && <p className="growth-note">💡 {m.note}</p>}
      <p className="muted small">Valeurs moyennes en pépinière (bonnes conditions, climat de Tunis). Hauteur sans le pot.</p>
    </section>
  );
}
