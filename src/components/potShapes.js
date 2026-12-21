// =====================================================================
// Formes et décors des pots — partagés par la 3D (Pot3D) et le dessin 2D (PotPreview).
// Profil : liste de points [rayon, hauteur] du bas vers le haut, hauteur 0 → 1.
// =====================================================================

export const POT_SHAPES = {
  cone: 'Classique (évasé)',
  boule: 'Boule',
  cylindre: 'Cylindre strié',
  urne: 'Nabeul (évasé à pied)',
  jarre: 'Jarre ventrue',
  anses: 'Jarre à anses',
  bol: 'Coupe basse',
};

export const POT_PATTERNS = {
  none: 'Uni',
  stripes: 'Rayures',
  dots: 'Pois',
  waves: 'Vagues',
  zigzag: 'Zigzag',
  nabeul: 'Fleurs de Nabeul (bleu)',
  sicilien: 'Arabesques jaunes (sicilien)',
  citrons: 'Citrons peints',
  figues: 'Figues de Barbarie peintes',
  frise: 'Frise de points colorés',
};

const sample = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));

/** Profil extérieur d'un pot (rayons pour un pot moyen, hauteur 1). */
export function potOutline(shape = 'cone') {
  switch (shape) {
    case 'boule':
      return {
        h: 0.92,
        pts: [...sample(16, (t) => [0.22 + 0.42 * Math.sin(Math.PI * (0.1 + 0.75 * t)), t * 0.94]), [0.425, 0.97], [0.415, 1]],
        inner: 0.38,
      };
    case 'cylindre':
      return {
        h: 1,
        pts: [...sample(28, (t) => [0.5 + 0.04 * t + 0.016 * Math.sin(t * Math.PI * 14), t * 0.97]), [0.548, 0.975], [0.548, 1]],
        inner: 0.52,
      };
    case 'urne':
      return {
        h: 1,
        pts: [
          ...sample(18, (t) => [t < 0.3 ? 0.47 + 0.05 * (1 - t / 0.3) ** 2 : 0.47 + 0.17 * ((t - 0.3) / 0.7) ** 1.6, t * 0.93]),
          [0.655, 0.935], [0.668, 0.96], [0.668, 0.995], [0.655, 1],
        ],
        inner: 0.62,
      };
    case 'jarre':
    case 'anses':
      return {
        h: 0.98,
        pts: [
          ...sample(18, (t) => [t < 0.55 ? 0.36 + 0.26 * Math.sin((Math.PI / 2) * (t / 0.55)) : 0.62 - 0.14 * ((t - 0.55) / 0.45), t * 0.9]),
          [0.5, 0.93], [0.575, 0.97], [0.6, 1],
        ],
        inner: 0.5,
        handles: shape === 'anses',
      };
    case 'bol':
      return {
        h: 0.55,
        pts: [...sample(12, (t) => [0.42 + 0.33 * t ** 0.8, t * 0.9]), [0.765, 0.92], [0.778, 0.96], [0.77, 1]],
        inner: 0.73,
      };
    default:
      return {
        h: 1,
        pts: [
          ...sample(12, (t) => [0.43 + 0.17 * t + 0.025 * Math.sin(Math.PI * t), t * 0.87]),
          [0.645, 0.87], [0.657, 0.89], [0.657, 0.985], [0.645, 1],
        ],
        inner: 0.565,
      };
  }
}

// ---------------------------------------------------------------------
// Décor peint (texture), le haut de l'image = le bord du pot
// ---------------------------------------------------------------------
function flower(g, x, y, r, c1, c2, leaf) {
  g.fillStyle = leaf;
  for (const a of [-0.9, 0.9]) {
    g.beginPath();
    g.ellipse(x + Math.sin(a) * r * 1.4, y + r * 1.2, r * 0.35, r * 0.8, a, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = c1;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    g.beginPath();
    g.ellipse(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.45, r * 0.25, a, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = c2;
  g.beginPath();
  g.arc(x, y, r * 0.3, 0, Math.PI * 2);
  g.fill();
}

export function paintPot(g, W, H, pot) {
  const color = pot?.color || '#c2673f';
  const accent = pot?.accent || '#a4532f';
  const pattern = pot?.pattern || 'none';
  g.fillStyle = color;
  g.fillRect(0, 0, W, H);
  g.fillStyle = accent;
  g.strokeStyle = accent;
  g.lineCap = 'round';
  const band = (y, h, c) => { g.fillStyle = c; g.fillRect(0, y, W, h); };
  if (pattern === 'stripes') {
    for (let y = 40; y < H; y += 110) g.fillRect(0, y, W, 34);
  } else if (pattern === 'dots') {
    for (let y = 30; y < H; y += 64) for (let x = (y / 64) % 2 ? 32 : 0; x < W + 32; x += 64) { g.beginPath(); g.arc(x, y, 13, 0, Math.PI * 2); g.fill(); }
  } else if (pattern === 'waves') {
    g.lineWidth = 14;
    for (let y = 60; y < H; y += 120) { g.beginPath(); for (let x = 0; x <= W; x += 8) g.lineTo(x, y + Math.sin((x / W) * Math.PI * 16) * 22); g.stroke(); }
  } else if (pattern === 'zigzag') {
    g.lineWidth = 14;
    for (let y = 70; y < H; y += 120) { g.beginPath(); for (let i = 0; i <= 32; i++) g.lineTo((i * W) / 32, y + (i % 2 ? -26 : 26)); g.stroke(); }
  } else if (pattern === 'nabeul') {
    // céramique de Nabeul : bandes de couleur en haut et en bas, fleurs bleues
    band(0, H * 0.16, accent);
    band(H * 0.88, H * 0.12, accent);
    g.fillStyle = '#20232a';
    g.fillRect(0, H * 0.16, W, 4);
    g.fillRect(0, H * 0.875, W, 4);
    for (let i = 0; i < 6; i++) {
      const x = (i + 0.5) * (W / 6);
      flower(g, x, H * 0.47, 52, '#1f3c8c', '#8fb3e8', '#2f6b4a');
      g.fillStyle = '#5d86d6';
      for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(x + W / 12, H * (0.33 + k * 0.17), 9, 0, Math.PI * 2); g.fill(); }
    }
  } else if (pattern === 'sicilien') {
    band(0, H * 0.07, '#1d2f7a');
    band(H * 0.07, H * 0.06, '#f2c230');
    g.lineWidth = 26;
    g.strokeStyle = accent;
    for (let i = 0; i < 4; i++) {
      const x = i * (W / 4);
      g.beginPath();
      g.moveTo(x, H * 0.85);
      g.bezierCurveTo(x + 60, H * 0.2, x + 200, H * 0.95, x + 250, H * 0.3);
      g.stroke();
      g.beginPath();
      g.arc(x + 250, H * 0.3, 40, Math.PI, Math.PI * 2.6);
      g.stroke();
      flower(g, x + 120, H * 0.55, 34, '#e8e2d0', '#d23b2a', '#2f7a3a');
    }
  } else if (pattern === 'citrons') {
    band(0, H * 0.06, '#1d2f7a');
    g.fillStyle = '#bfe1f3';
    for (let i = 0; i < 40; i++) { g.beginPath(); g.arc((i * 97) % W, 60 + ((i * 53) % (H - 100)), 18, 0, Math.PI * 2); g.fill(); }
    for (let i = 0; i < 5; i++) {
      const x = (i + 0.5) * (W / 5);
      g.fillStyle = '#3f8a3c';
      g.beginPath(); g.ellipse(x - 45, H * 0.38, 22, 60, -0.8, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(x + 50, H * 0.4, 22, 60, 0.8, 0, Math.PI * 2); g.fill();
      g.fillStyle = accent;
      g.beginPath(); g.ellipse(x, H * 0.55, 62, 74, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#e0a417';
      g.beginPath(); g.ellipse(x + 18, H * 0.6, 26, 34, 0, 0, Math.PI * 2); g.fill();
    }
  } else if (pattern === 'figues') {
    band(0, H * 0.06, '#1d2f7a');
    for (let i = 0; i < 5; i++) {
      const x = (i + 0.5) * (W / 5);
      g.fillStyle = accent;
      g.beginPath(); g.ellipse(x, H * 0.62, 55, 85, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(x - 50, H * 0.4, 38, 60, -0.5, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#2f6b2f';
      g.lineWidth = 4;
      for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(x - 40 + k * 20, H * 0.45); g.lineTo(x - 40 + k * 20, H * 0.8); g.stroke(); }
      g.fillStyle = '#f08a1a';
      for (const [dx, dy] of [[-20, 0.3], [25, 0.28], [-70, 0.2]]) { g.beginPath(); g.ellipse(x + dx, H * dy, 18, 22, 0, 0, Math.PI * 2); g.fill(); }
    }
  } else if (pattern === 'frise') {
    band(H * 0.42, H * 0.2, '#f6f3ea');
    g.strokeStyle = '#20232a';
    g.lineWidth = 4;
    g.beginPath(); g.moveTo(0, H * 0.42); g.lineTo(W, H * 0.42); g.moveTo(0, H * 0.62); g.lineTo(W, H * 0.62); g.stroke();
    const cols = ['#d23b2a', '#f2c230', '#2f7a3a', '#1f3c8c'];
    for (let i = 0; i < 26; i++) { g.fillStyle = cols[i % 4]; g.beginPath(); g.arc((i + 0.5) * (W / 26), H * 0.52, 11, 0, Math.PI * 2); g.fill(); }
    g.strokeStyle = '#20232a';
    g.beginPath();
    for (let x = 0; x <= W; x += 6) g.lineTo(x, H * 0.52 + Math.sin(x / 18) * 14);
    g.stroke();
  }
  // grain : beaucoup pour la terre cuite, très léger pour l'émail
  const grain = pot?.category === 'naturel' ? 0.13 : 0.03;
  const img = g.getImageData(0, 0, W, H);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (rnd() - 0.5) * 255 * grain;
    img.data[i] += n;
    img.data[i + 1] += n * 0.9;
    img.data[i + 2] += n * 0.8;
  }
  g.putImageData(img, 0, 0);
}

const cache = new Map();
/** Image du décor (pour le dessin 2D), mise en cache. */
export function potPatternURL(pot) {
  if (typeof document === 'undefined') return null;
  const key = [pot?.color, pot?.accent, pot?.pattern, pot?.category].join('|');
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d');
  g.scale(0.5, 0.5);
  paintPot(g, 1024, 512, pot);
  const url = c.toDataURL('image/png');
  cache.set(key, url);
  return url;
}
