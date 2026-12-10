// =====================================================================
// Plantes en 3D (sans images) : chaque plante est construite en volume
// — feuilles, tiges, fleurs, épines… — selon sa forme réelle.
// buildPlant(THREE, plant, pot) → THREE.Group posé sur la terre du pot.
// =====================================================================

// ---------- Hasard reproductible (même plante = même dessin) ----------
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hashStr = (s) => [...String(s)].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7);
const noise2 = (x, y) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

// ---------- Couleurs des feuilles (motifs) ----------
const C = (THREE, hex) => new THREE.Color(hex);
const PAT = {
  solid: (a) => (THREE) => { const c = C(THREE, a); return () => c; },
  edge: (a, b, k = 0.72) => (THREE) => { const ca = C(THREE, a), cb = C(THREE, b); return (s) => (Math.abs(s) > k ? cb : ca); },
  center: (a, b, k = 0.28) => (THREE) => { const ca = C(THREE, a), cb = C(THREE, b); return (s) => (Math.abs(s) < k ? cb : ca); },
  veins: (a, b) => (THREE) => {
    const ca = C(THREE, a), cb = C(THREE, b);
    return (s, t) => (Math.abs(s) < 0.07 || Math.abs(((t * 7 + Math.abs(s) * 1.6) % 1) - 0.5) < 0.06 ? cb : ca);
  },
  bands: (a, b) => (THREE) => { const ca = C(THREE, a), cb = C(THREE, b); return (s, t) => (Math.sin(t * 34 + s * 2.5) > 0.35 ? cb : ca); },
  spots: (a, b, d = 0.86) => (THREE) => { const ca = C(THREE, a), cb = C(THREE, b); return (s, t) => (noise2(Math.round(s * 4), Math.round(t * 14)) > d ? cb : ca); },
  twoTone: (a, b, c, k = 0.55) => (THREE) => {
    const ca = C(THREE, a), cb = C(THREE, b), cc = C(THREE, c);
    return (s) => (Math.abs(s) > 0.86 ? cc : Math.abs(s) < k ? cb : ca);
  },
  // fines mouchetures (croton Gold Dust) : beaucoup de petits points jaunes
  dots: (a, b, d = 0.7, seed = 0) => (THREE) => {
    const ca = C(THREE, a), cb = C(THREE, b);
    return (s, t) => (noise2(Math.round(s * 5 + seed), Math.round(t * 24 + seed * 3)) > d ? cb : ca);
  },
  tip: (a, b) => (THREE) => { const ca = C(THREE, a), cb = C(THREE, b); return (s, t) => ca.clone().lerp(cb, Math.max(0, (t - 0.55) / 0.45)); },
};

// ---------- Géométrie d'une feuille (grille → couleurs et courbure) ----------
const SHAPES = {
  ovate: (t) => (t < 0.35 ? Math.sin((t / 0.35) * Math.PI / 2) : Math.cos(((t - 0.35) / 0.65) * Math.PI / 2)),
  lanceolate: (t) => Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.05)), 0.75),
  strap: (t) => (t < 0.08 ? 0.7 + t * 3.7 : t > 0.86 ? (1 - t) / 0.14 : 1),
  elliptic: (t) => Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.97 + 0.02)), 0.85),
  round: (t) => Math.pow(Math.sin(Math.PI * t), 0.5),
  heart: (t) => (t < 0.18 ? 0.75 + (t / 0.18) * 0.25 : Math.cos(((t - 0.18) / 0.82) * Math.PI / 2) ** 0.8),
  petal: (t) => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.7)), 0.6),
  needle: (t) => (t > 0.85 ? (1 - t) / 0.15 : 1),
  paddle: (t) => (t < 0.25 ? (t / 0.25) * 0.15 : 0.15 + 0.85 * Math.sin(((t - 0.25) / 0.75) * Math.PI) ** 0.6),
  arrow: (t) => (t < 0.25 ? 0.55 + t * 1.8 : Math.cos(((t - 0.25) / 0.75) * Math.PI / 2)),
};

function leafGeometry(THREE, { shape = 'ovate', len = 0.2, wid = 0.08, bend = -0.25, fold = 0.18, color, rows = 12, cols = 6, offset = 0 }) {
  const f = SHAPES[shape] || SHAPES.ovate;
  const colorFn = (color || PAT.solid('#3f7d3a'))(THREE);
  const pos = [];
  const col = [];
  const idx = [];
  for (let i = 0; i <= rows; i++) {
    const t = i / rows;
    const fw = f(Math.min(1, Math.max(0, t)));
    const w = (fw > 0.0001 ? fw : 0.0001) * wid;
    for (let j = 0; j <= cols; j++) {
      const s = (j / cols) * 2 - 1;
      const x = (s * w) / 2;
      const y = (t + offset) * len;
      const z = bend * t * t * len - fold * Math.abs(s) * w * 0.5;
      pos.push(x, y, z);
      const c = colorFn(s, t);
      const shade = 0.72 + 0.28 * t; // base un peu plus sombre
      col.push(c.r * shade, c.g * shade, c.b * shade);
    }
  }
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < cols; j++) {
      const a = i * (cols + 1) + j;
      const b = a + cols + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// ---------- Orientation ----------
const UP = (THREE) => new THREE.Vector3(0, 1, 0);
/** Matrice : l'axe +Y de la feuille suit `dir`, sa face (+Z) regarde vers le haut. */
function leafMatrix(THREE, pos, dir, roll = 0, scale = 1) {
  const y = dir.clone().normalize();
  let x = new THREE.Vector3().crossVectors(UP(THREE), y);
  if (x.lengthSq() < 1e-4) x.set(1, 0, 0);
  x.normalize();
  const z = new THREE.Vector3().crossVectors(x, y).normalize();
  if (roll) {
    const q = new THREE.Quaternion().setFromAxisAngle(y, roll);
    x.applyQuaternion(q);
    z.applyQuaternion(q);
  }
  const m = new THREE.Matrix4().makeBasis(x, y, z);
  m.scale(new THREE.Vector3(scale, scale, scale));
  m.setPosition(pos);
  return m;
}
/** Matrice : l'axe +Z suit `dir` (fleurs). */
function faceMatrix(THREE, pos, dir, scale = 1, spin = 0) {
  const z = dir.clone().normalize();
  let x = new THREE.Vector3().crossVectors(UP(THREE), z);
  if (x.lengthSq() < 1e-4) x.set(1, 0, 0);
  x.normalize();
  const y = new THREE.Vector3().crossVectors(z, x);
  const m = new THREE.Matrix4().makeBasis(x, y, z);
  if (spin) m.multiply(new THREE.Matrix4().makeRotationZ(spin));
  m.scale(new THREE.Vector3(scale, scale, scale));
  m.setPosition(pos);
  return m;
}
const dirFrom = (THREE, yaw, elev) => new THREE.Vector3(Math.cos(elev) * Math.cos(yaw), Math.sin(elev), Math.cos(elev) * Math.sin(yaw));

// ---------- Matériaux ----------
function mats(THREE) {
  return {
    leaf: new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.55, metalness: 0 }),
    glossy: new THREE.MeshPhysicalMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.3 }),
    stem: new THREE.MeshStandardMaterial({ color: 0x5b7a3a, roughness: 0.8 }),
    wood: new THREE.MeshStandardMaterial({ color: 0x6b4a33, roughness: 0.9 }),
  };
}

/** Plusieurs feuilles identiques en un seul objet (rapide). */
function instanced(THREE, geo, mat, matrices) {
  const m = new THREE.InstancedMesh(geo, mat, Math.max(1, matrices.length));
  matrices.forEach((mx, i) => m.setMatrixAt(i, mx));
  m.count = matrices.length;
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
/** Feuilles réparties en plusieurs couleurs. */
function leafSet(THREE, group, base, colors, placements, mat) {
  // (base peut fixer rows / cols pour des motifs plus fins)
  const buckets = colors.map(() => []);
  placements.forEach((p, i) => buckets[i % colors.length].push(p));
  colors.forEach((color, k) => {
    if (!buckets[k].length) return;
    group.add(instanced(THREE, leafGeometry(THREE, { ...base, color }), mat, buckets[k]));
  });
}
function tube(THREE, points, r, mat, rEnd) {
  const curve = new THREE.CatmullRomCurve3(points);
  const g = new THREE.TubeGeometry(curve, Math.max(8, points.length * 6), r, 6, false);
  if (rEnd != null) {
    // tige qui s'affine
    const p = g.attributes.position;
    const n = g.parameters.tubularSegments;
    const rs = g.parameters.radialSegments + 1;
    for (let i = 0; i <= n; i++) {
      const c = curve.getPointAt(i / n);
      const k = 1 - (i / n) * (1 - rEnd / r);
      for (let j = 0; j < rs; j++) {
        const v = i * rs + j;
        p.setXYZ(v, c.x + (p.getX(v) - c.x) * k, c.y + (p.getY(v) - c.y) * k, c.z + (p.getZ(v) - c.z) * k);
      }
    }
    g.computeVertexNormals();
  }
  const m = new THREE.Mesh(g, mat);
  m.castShadow = true;
  return m;
}

// ---------- Fleurs ----------
function addFlowers(THREE, group, R, list, f) {
  if (!list.length) return;
  const petals = [];
  const centers = [];
  const n = f.petals ?? 5;
  const kind = f.kind || 'star';
  for (const { pos, dir, size } of list) {
    const fm = faceMatrix(THREE, pos, dir, size * (f.scale ?? 1.8), R() * Math.PI);
    if (kind === 'rose') {
      for (let ring = 0; ring < 4; ring++) {
        const k = 4 + ring * 2;
        for (let i = 0; i < k; i++) {
          const a = (i / k) * Math.PI * 2 + ring * 0.6;
          const tilt = 1.25 - ring * 0.28;
          petals.push(fm.clone().multiply(leafMatrix(THREE, new THREE.Vector3(0, 0, 0.02 * ring), new THREE.Vector3(Math.cos(a) * Math.cos(tilt), Math.sin(a) * Math.cos(tilt), Math.sin(tilt)), 0, 0.55 + ring * 0.18)));
        }
      }
    } else {
      const tilt = kind === 'cup' ? 0.55 : kind === 'trumpet' ? 0.35 : 0.12;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const local = leafMatrix(THREE, new THREE.Vector3(0, 0, kind === 'trumpet' ? 0.25 : 0), new THREE.Vector3(Math.cos(a) * Math.cos(tilt), Math.sin(a) * Math.cos(tilt), Math.sin(tilt)), 0, 1);
        petals.push(fm.clone().multiply(local));
      }
    }
    if (f.center !== false) centers.push(fm.clone().multiply(new THREE.Matrix4().makeScale(1, 1, 0.6)));
  }
  const petalGeo = leafGeometry(THREE, {
    shape: f.shape || 'petal', len: f.petalLen ?? 0.5, wid: f.petalWid ?? 0.32, bend: f.bend ?? 0.15, fold: 0.05,
    color: PAT.tip(f.colorBase || f.color, f.color), rows: 6, cols: 4,
  });
  const pm = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.6, emissive: new THREE.Color(f.color), emissiveIntensity: 0.06 });
  group.add(instanced(THREE, petalGeo, pm, petals));
  if (centers.length) {
    const cg = kind === 'trumpet' ? new THREE.ConeGeometry(0.1, 0.3, 10, 1, true).rotateX(-Math.PI / 2).translate(0, 0, 0.12) : new THREE.SphereGeometry(f.centerSize ?? 0.12, 10, 8);
    group.add(instanced(THREE, cg, new THREE.MeshStandardMaterial({ color: f.centerColor || (kind === 'trumpet' ? f.color : '#f3c33c'), roughness: 0.7, side: THREE.DoubleSide }), centers));
  }
}
/** Bouquet de petites fleurs (géranium, kalanchoé, hortensia…). */
function clusterPoints(THREE, R, center, dir, n, radius, size) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const v = new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).normalize();
    if (v.dot(dir) < -0.2) v.negate();
    out.push({ pos: center.clone().addScaledVector(v, radius * (0.6 + R() * 0.4)), dir: v.clone().lerp(dir, 0.5).normalize(), size });
  }
  return out;
}

// ======================================================================
// Formes de plantes
// ======================================================================
function bush(THREE, g, R, ctx, sp) {
  const { y0, H, W, M } = ctx;
  const n = Math.round((sp.count ?? 70) * 1.5);
  const placements = [];
  const top = [];
  for (let i = 0; i < n; i++) {
    const yaw = R() * Math.PI * 2;
    const ph = Math.asin(R() * 0.95);
    const rr = 0.35 + R() * 0.65;
    const pos = new THREE.Vector3(Math.cos(ph) * Math.cos(yaw) * W * rr, y0 + H * (sp.lift ?? 0.22) + Math.sin(ph) * H * 0.6 * rr, Math.cos(ph) * Math.sin(yaw) * W * rr);
    const out = pos.clone().sub(new THREE.Vector3(0, y0, 0)).normalize();
    const dir = out.lerp(new THREE.Vector3(0, 1, 0), sp.upright ?? 0.25).normalize();
    placements.push(leafMatrix(THREE, pos, dir, (R() - 0.5) * 0.8, 1.05 + R() * 0.5));
    top.push({ pos, out });
  }
  // tiges cachées dans le feuillage
  for (let i = 0; i < (sp.stems ?? 5); i++) {
    const a = R() * Math.PI * 2;
    const t = top[i % top.length].pos;
    g.add(tube(THREE, [new THREE.Vector3(Math.cos(a) * 0.03, y0 - 0.01, Math.sin(a) * 0.03), new THREE.Vector3(t.x * 0.4, y0 + (t.y - y0) * 0.5, t.z * 0.4), t], 0.012 * ctx.s, sp.woody ? M.wood : M.stem, 0.005));
  }
  leafSet(THREE, g, { shape: sp.shape, len: sp.len, wid: sp.wid, bend: sp.bend ?? -0.3, fold: sp.fold ?? 0.2 }, sp.colors, placements, sp.glossy ? M.glossy : M.leaf);
  if (sp.flower) {
    const f = sp.flower;
    const list = [];
    const heads = f.heads ?? 6;
    for (let i = 0; i < heads; i++) {
      const yaw = R() * Math.PI * 2;
      const ph = 0.25 + R() * (f.low ? 1.2 : 1.05);
      const pos = new THREE.Vector3(Math.cos(ph) * Math.cos(yaw) * W * 1.02, y0 + H * (sp.lift ?? 0.22) + Math.sin(ph) * H * 0.62, Math.cos(ph) * Math.sin(yaw) * W * 1.02);
      const dir = pos.clone().sub(new THREE.Vector3(0, y0 + H * 0.3, 0)).normalize();
      if (f.stalks) {
        const tip = new THREE.Vector3(Math.cos(yaw) * W * 0.45 * R(), y0 + H * (0.85 + R() * 0.25), Math.sin(yaw) * W * 0.45 * R());
        g.add(tube(THREE, [new THREE.Vector3(0, y0, 0), new THREE.Vector3(tip.x * 0.4, y0 + (tip.y - y0) * 0.6, tip.z * 0.4), tip], 0.006 * ctx.s, M.stem));
        list.push({ pos: tip, dir: new THREE.Vector3(tip.x, 0.6, tip.z).normalize(), size: (f.size ?? 0.1) * ctx.s });
      } else if (f.cluster) list.push(...clusterPoints(THREE, R, pos, dir, f.cluster, f.clusterR ?? 0.06 * ctx.s, f.size ?? 0.05 * ctx.s));
      else list.push({ pos, dir, size: (f.size ?? 0.1) * ctx.s * (0.85 + R() * 0.3) });
    }
    addFlowers(THREE, g, R, list, f);
  }
  if (sp.fruit) {
    const ms = [];
    for (let i = 0; i < (sp.fruit.n ?? 6); i++) {
      const yaw = R() * Math.PI * 2;
      const ph = R() * 0.9;
      ms.push(new THREE.Matrix4().compose(
        new THREE.Vector3(Math.cos(ph) * Math.cos(yaw) * W * 0.95, y0 + H * (sp.lift ?? 0.22) + Math.sin(ph) * H * 0.5, Math.cos(ph) * Math.sin(yaw) * W * 0.95),
        new THREE.Quaternion(), new THREE.Vector3(1, 1.15, 1).multiplyScalar(sp.fruit.size * ctx.s)));
    }
    g.add(instanced(THREE, new THREE.SphereGeometry(1, 14, 10), new THREE.MeshPhysicalMaterial({ color: sp.fruit.color, roughness: 0.45, clearcoat: 0.4 }), ms));
  }
}

/** Arbuste à tiges dressées, feuilles en spirale le long des tiges (croton). */
function stems(THREE, g, R, ctx, sp) {
  const { y0, H, W, s, M } = ctx;
  const nS = sp.stems ?? 4;
  const placements = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < nS; i++) {
    const a = (i / nS) * Math.PI * 2 + R() * 0.6;
    const tall = i === 0 ? 1 : 0.62 + R() * 0.3;
    const base = new THREE.Vector3(Math.cos(a) * 0.025 * s, y0 - 0.01, Math.sin(a) * 0.025 * s);
    const lean = (i === 0 ? 0.08 : 0.32 + R() * 0.25) * W * (sp.spread ?? 1);
    const top = new THREE.Vector3(Math.cos(a) * lean, y0 + H * tall, Math.sin(a) * lean);
    const mid = base.clone().lerp(top, 0.5).add(new THREE.Vector3(Math.cos(a) * lean * 0.15, 0, Math.sin(a) * lean * 0.15));
    const curve = new THREE.CatmullRomCurve3([base, mid, top]);
    g.add(tube(THREE, [base, mid, top], 0.014 * s, sp.woody ? M.wood : M.stem, 0.007 * s));
    const per = Math.round((sp.perStem ?? 22) * (0.6 + tall * 0.4));
    for (let j = 0; j < per; j++) {
      const k = 0.18 + (j / per) * 0.82; // pas de feuilles tout en bas
      const pos = curve.getPointAt(k);
      const yaw = j * golden + i * 1.3 + (R() - 0.5) * 0.5;
      // en bas : feuilles plus horizontales et retombantes ; en haut : plus dressées
      const elev = 0.05 + k * 0.7 + (R() - 0.5) * 0.3;
      const size = (0.75 + Math.sin(k * Math.PI) * 0.45) * (0.9 + R() * 0.25) * (k > 0.93 ? 0.7 : 1);
      placements.push(leafMatrix(THREE, pos, dirFrom(THREE, yaw, elev), (R() - 0.5) * 1.8, size));
    }
  }
  leafSet(THREE, g, { shape: sp.shape, len: sp.len, wid: sp.wid, bend: sp.bend ?? -0.35, fold: sp.fold ?? 0.25, rows: sp.rows ?? 12, cols: sp.cols ?? 6 },
    sp.colors, placements, sp.glossy ? M.glossy : M.leaf);
}

function rosette(THREE, g, R, ctx, sp) {
  const { y0, H, s, M } = ctx;
  const rings = sp.rings ?? 4;
  const placements = [];
  for (let r = 0; r < rings; r++) {
    const k = (sp.perRing ?? 6) + r * 2;
    const t = r / Math.max(1, rings - 1);
    const elev = (sp.elevIn ?? 1.3) - t * ((sp.elevIn ?? 1.3) - (sp.elevOut ?? 0.45));
    for (let i = 0; i < k; i++) {
      const yaw = (i / k) * Math.PI * 2 + r * 0.45 + R() * 0.15;
      placements.push(leafMatrix(THREE, new THREE.Vector3(0, y0 + (sp.lift ?? 0.005), 0), dirFrom(THREE, yaw, elev), 0, (0.75 + t * 0.65) * (0.9 + R() * 0.2)));
    }
  }
  leafSet(THREE, g, { shape: sp.shape || 'lanceolate', len: sp.len ?? H * 0.75, wid: sp.wid ?? 0.09 * s, bend: sp.bend ?? -0.2, fold: sp.fold ?? 0.55 }, sp.colors, placements, M.glossy);
  if (sp.cluster) {
    // plusieurs petites rosettes (sedum)
    for (let c = 0; c < sp.cluster; c++) {
      const a = (c / sp.cluster) * Math.PI * 2;
      const ctr = new THREE.Vector3(Math.cos(a) * ctx.soilR * 0.55, y0 + 0.03, Math.sin(a) * ctx.soilR * 0.55);
      const pl = [];
      for (let i = 0; i < 10; i++) pl.push(leafMatrix(THREE, ctr, dirFrom(THREE, (i / 10) * Math.PI * 2, 0.9 - (i % 2) * 0.35), 0, 0.6));
      leafSet(THREE, g, { shape: sp.shape || 'round', len: (sp.len ?? 0.12) * 0.7, wid: (sp.wid ?? 0.08) * 0.8, bend: 0.1, fold: 0.5 }, sp.colors, pl, M.glossy);
    }
  }
}

function sword(THREE, g, R, ctx, sp) {
  const { y0, H, s, M } = ctx;
  const n = sp.count ?? 8;
  const placements = [];
  for (let i = 0; i < n; i++) {
    const yaw = R() * Math.PI * 2;
    const off = new THREE.Vector3(Math.cos(yaw) * 0.08 * s * R(), y0, Math.sin(yaw) * 0.08 * s * R());
    const elev = (sp.elevMin ?? 1.25) + R() * ((sp.elevMax ?? 1.5) - (sp.elevMin ?? 1.25));
    placements.push(leafMatrix(THREE, off, dirFrom(THREE, yaw, elev), (R() - 0.5) * 1.6, 0.65 + R() * 0.4));
  }
  leafSet(THREE, g, { shape: sp.shape || 'strap', len: sp.len ?? H, wid: sp.wid ?? 0.1 * s, bend: sp.bend ?? -0.08, fold: sp.fold ?? 0.3, rows: 18 }, sp.colors, placements, M.glossy);
}

function cactus(THREE, g, R, ctx, sp) {
  const { y0, H, s } = ctx;
  const mat = new THREE.MeshStandardMaterial({ color: sp.color || '#4f8a3c', roughness: 0.6 });
  const col = (h, r) => {
    const pts = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const y = t * h;
      const rr = t > 0.8 ? r * Math.sqrt(Math.max(0, 1 - ((t - 0.8) / 0.2) ** 2)) : r;
      pts.push(new THREE.Vector2(Math.max(0.001, rr), y));
    }
    const geo = new THREE.LatheGeometry(pts, 40);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const a = Math.atan2(z, x);
      const k = 1 + 0.09 * Math.cos(a * (sp.ribs ?? 9));
      p.setX(i, x * k);
      p.setZ(i, z * k);
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    return m;
  };
  const r = (sp.r ?? 0.13) * s;
  const main = col(H, r);
  main.position.y = y0 - 0.02;
  g.add(main);
  const spines = [];
  const addSpines = (base, h, rad, n) => {
    const ribs = sp.ribs ?? 9;
    for (let k = 0; k < ribs; k++)
      for (let j = 1; j < n; j++) {
        const a = (k / ribs) * Math.PI * 2;
        const y = (j / n) * h * 0.85;
        spines.push(new THREE.Matrix4().compose(base.clone().add(new THREE.Vector3(Math.cos(a) * rad * 1.09, y, Math.sin(a) * rad * 1.09)), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1).multiplyScalar((sp.spikes?.size ?? 0.012) * s)));
      }
  };
  addSpines(new THREE.Vector3(0, y0, 0), H, r, 9);
  // bras
  for (let i = 0; i < (sp.arms ?? 2); i++) {
    const a = i * Math.PI + 0.6;
    const hy = H * (0.35 + i * 0.15);
    const ah = H * 0.4;
    const ar = r * 0.65;
    const elbow = tube(THREE, [new THREE.Vector3(0, y0 + hy, 0), new THREE.Vector3(Math.cos(a) * r * 1.8, y0 + hy + 0.02, Math.sin(a) * r * 1.8), new THREE.Vector3(Math.cos(a) * r * 2.1, y0 + hy + 0.1 * s, Math.sin(a) * r * 2.1)], ar, mat);
    g.add(elbow);
    const arm = col(ah, ar);
    arm.position.set(Math.cos(a) * r * 2.1, y0 + hy + 0.06 * s, Math.sin(a) * r * 2.1);
    g.add(arm);
    addSpines(arm.position.clone(), ah, ar, 5);
  }
  g.add(instanced(THREE, new THREE.SphereGeometry(1, 6, 4), new THREE.MeshStandardMaterial({ color: '#f4eecf', roughness: 0.5 }), spines));
  if (sp.flower) addFlowers(THREE, g, R, [{ pos: new THREE.Vector3(0, y0 + H, 0), dir: new THREE.Vector3(0, 1, 0), size: 0.09 * s }], sp.flower);
}

function tree(THREE, g, R, ctx, sp) {
  const { y0, H, W, s, M } = ctx;
  const trunkTop = y0 + H * (sp.trunk ?? 0.45);
  const lean = (R() - 0.5) * 0.08 * s;
  g.add(tube(THREE, [new THREE.Vector3(0, y0 - 0.02, 0), new THREE.Vector3(lean, y0 + H * 0.2, 0), new THREE.Vector3(-lean, trunkTop, lean)], (sp.trunkR ?? 0.03) * s * (sp.thick ?? 1), M.wood, (sp.trunkR ?? 0.03) * s * 0.6));
  const tips = [];
  for (let i = 0; i < (sp.branches ?? 5); i++) {
    const a = (i / (sp.branches ?? 5)) * Math.PI * 2 + R() * 0.5;
    const end = new THREE.Vector3(Math.cos(a) * W * 0.55, trunkTop + H * (0.15 + R() * 0.25), Math.sin(a) * W * 0.55);
    g.add(tube(THREE, [new THREE.Vector3(-lean, trunkTop - 0.03, lean), new THREE.Vector3(end.x * 0.5, (trunkTop + end.y) / 2, end.z * 0.5), end], 0.015 * s, M.wood, 0.007 * s));
    tips.push(end);
  }
  const placements = [];
  const n = sp.count ?? 90;
  for (let i = 0; i < n; i++) {
    const tip = tips[i % tips.length];
    const v = new THREE.Vector3(R() - 0.5, R() * 0.8 - 0.2, R() - 0.5).normalize();
    const pos = tip.clone().addScaledVector(v, (sp.spread ?? 0.13) * s * (0.3 + R() * 0.7));
    placements.push(leafMatrix(THREE, pos, v.clone().lerp(new THREE.Vector3(0, 1, 0), 0.3), R() * 3, 0.8 + R() * 0.4));
  }
  leafSet(THREE, g, { shape: sp.shape || 'ovate', len: sp.len ?? 0.06 * s, wid: sp.wid ?? 0.035 * s, bend: sp.bend ?? -0.2, fold: sp.fold ?? 0.3 }, sp.colors, placements, sp.glossy === false ? M.leaf : M.glossy);
  if (sp.fruit) {
    const ms = tips.flatMap((t) => [0, 1].map(() => new THREE.Matrix4().compose(t.clone().add(new THREE.Vector3((R() - 0.5) * 0.12 * s, -0.04 * s - R() * 0.05 * s, (R() - 0.5) * 0.12 * s)), new THREE.Quaternion(), new THREE.Vector3(1, 1.15, 1).multiplyScalar(sp.fruit.size * s))));
    g.add(instanced(THREE, new THREE.SphereGeometry(1, 14, 10), new THREE.MeshPhysicalMaterial({ color: sp.fruit.color, roughness: 0.45, clearcoat: 0.4 }), ms));
  }
  if (sp.flower) addFlowers(THREE, g, R, tips.map((p) => ({ pos: p.clone().add(new THREE.Vector3(0, 0.03 * s, 0)), dir: new THREE.Vector3(0, 1, 0).lerp(p.clone().setY(0).normalize(), 0.4).normalize(), size: (sp.flower.size ?? 0.08) * s })), sp.flower);
}

function trailing(THREE, g, R, ctx, sp) {
  const { y0, s, rimY, rimR, M } = ctx;
  const vines = sp.vines ?? 6;
  const placements = [];
  for (let v = 0; v < vines; v++) {
    const a = (v / vines) * Math.PI * 2 + R() * 0.4;
    const drop = (sp.drop ?? 0.45) * s * (0.6 + R() * 0.6);
    const pts = [
      new THREE.Vector3(Math.cos(a) * 0.05 * s, y0, Math.sin(a) * 0.05 * s),
      new THREE.Vector3(Math.cos(a) * rimR * 0.6, rimY + 0.08 * s, Math.sin(a) * rimR * 0.6),
      new THREE.Vector3(Math.cos(a) * (rimR + 0.05 * s), rimY + 0.02 * s, Math.sin(a) * (rimR + 0.05 * s)),
      new THREE.Vector3(Math.cos(a + 0.15) * (rimR + 0.1 * s), rimY - drop * 0.5, Math.sin(a + 0.15) * (rimR + 0.1 * s)),
      new THREE.Vector3(Math.cos(a + 0.3) * (rimR + 0.13 * s), rimY - drop, Math.sin(a + 0.3) * (rimR + 0.13 * s)),
    ];
    g.add(tube(THREE, pts, 0.008 * s, M.stem, 0.004 * s));
    const curve = new THREE.CatmullRomCurve3(pts);
    const n = sp.perVine ?? 10;
    for (let i = 1; i <= n; i++) {
      const t = i / (n + 0.5);
      const p = curve.getPointAt(t);
      const out = p.clone().setY(0).normalize();
      const side = i % 2 ? 1 : -1;
      const tangent = curve.getTangentAt(t);
      const d = out.clone().multiplyScalar(0.8).add(new THREE.Vector3().crossVectors(tangent, UP(THREE)).normalize().multiplyScalar(side * 0.6)).add(new THREE.Vector3(0, t < 0.35 ? 0.5 : -0.35, 0)).normalize();
      placements.push(leafMatrix(THREE, p, d, side * 0.4, 0.75 + R() * 0.4));
    }
  }
  // quelques feuilles au centre
  for (let i = 0; i < (sp.center ?? 10); i++) {
    const yaw = R() * Math.PI * 2;
    placements.push(leafMatrix(THREE, new THREE.Vector3(Math.cos(yaw) * 0.08 * s, y0 + 0.04 * s + R() * 0.12 * s, Math.sin(yaw) * 0.08 * s), dirFrom(THREE, yaw, 0.5 + R() * 0.6), 0, 0.9));
  }
  leafSet(THREE, g, { shape: sp.shape || 'heart', len: sp.len ?? 0.09 * s, wid: sp.wid ?? 0.075 * s, bend: -0.2, fold: 0.15, offset: sp.shape === 'heart' ? -0.12 : 0 }, sp.colors, placements, M.glossy);
  if (sp.flower) {
    const list = [];
    for (let i = 0; i < (sp.flower.heads ?? 4); i++) {
      const a = R() * Math.PI * 2;
      list.push(...clusterPoints(THREE, R, new THREE.Vector3(Math.cos(a) * rimR * 0.9, rimY + 0.05 * s, Math.sin(a) * rimR * 0.9), new THREE.Vector3(Math.cos(a), 0.6, Math.sin(a)).normalize(), sp.flower.cluster ?? 1, 0.04 * s, (sp.flower.size ?? 0.05) * s));
    }
    addFlowers(THREE, g, R, list, sp.flower);
  }
}

function fronds(THREE, g, R, ctx, sp) {
  // palmiers, fougères, ZZ, pilea… : tiges arquées avec folioles
  const { y0, H, W, s, M } = ctx;
  const n = sp.fronds ?? 9;
  const placements = [];
  for (let f = 0; f < n; f++) {
    const yaw = (f / n) * Math.PI * 2 + R() * 0.3;
    const elev = (sp.elevMin ?? 0.7) + R() * ((sp.elevMax ?? 1.35) - (sp.elevMin ?? 0.7));
    const L = H * (sp.lenK ?? 1) * (0.7 + R() * 0.35);
    const arch = sp.arch ?? 0.35;
    const p0 = new THREE.Vector3(Math.cos(yaw) * 0.02, y0, Math.sin(yaw) * 0.02);
    const d = dirFrom(THREE, yaw, elev);
    const p1 = p0.clone().addScaledVector(d, L * 0.5);
    const p2 = p0.clone().addScaledVector(d, L).add(new THREE.Vector3(Math.cos(yaw) * W * arch, -L * arch * 0.6, Math.sin(yaw) * W * arch));
    const pts = [p0, p1, p2];
    g.add(tube(THREE, pts, (sp.stemR ?? 0.008) * s, sp.stemMat === 'wood' ? M.wood : M.stem, 0.003 * s));
    const curve = new THREE.CatmullRomCurve3(pts);
    const k = sp.leaflets ?? 12;
    for (let i = 0; i < k; i++) {
      const t = (sp.start ?? 0.25) + (i / k) * (1 - (sp.start ?? 0.25));
      const p = curve.getPointAt(Math.min(0.99, t));
      const tan = curve.getTangentAt(Math.min(0.99, t));
      const side = new THREE.Vector3().crossVectors(tan, UP(THREE)).normalize();
      const sc = (sp.taper === false ? 1 : 1 - t * 0.55) * (0.85 + R() * 0.3);
      for (const sg of sp.single ? [1] : [1, -1]) {
        const dd = side.clone().multiplyScalar(sg).add(tan.clone().multiplyScalar(sp.forward ?? 0.6)).add(new THREE.Vector3(0, sp.lift ?? 0.1, 0)).normalize();
        placements.push(leafMatrix(THREE, p, dd, sg * 0.3, sc));
      }
    }
    if (sp.tipLeaf) placements.push(leafMatrix(THREE, curve.getPointAt(0.99), curve.getTangentAt(0.99).add(new THREE.Vector3(0, 0.3, 0)).normalize(), 0, 1.3));
  }
  leafSet(THREE, g, { shape: sp.shape || 'lanceolate', len: sp.len ?? 0.08 * s, wid: sp.wid ?? 0.025 * s, bend: sp.bend ?? -0.3, fold: sp.fold ?? 0.2 }, sp.colors, placements, sp.glossy ? M.glossy : M.leaf);
}

function bigLeaf(THREE, g, R, ctx, sp) {
  // grandes feuilles sur pétioles (monstera, ficus lyrata, alocasia, anthurium…)
  const { y0, H, W, s, M } = ctx;
  const n = Math.round((sp.leaves ?? 7) * 1.25);
  const placements = [];
  const heads = [];
  for (let i = 0; i < n; i++) {
    const yaw = (i / n) * Math.PI * 2 + R() * 0.5;
    const h = H * (0.35 + R() * (sp.tall ?? 0.45));
    const r = W * (0.15 + R() * 0.35);
    const end = new THREE.Vector3(Math.cos(yaw) * r, y0 + h, Math.sin(yaw) * r);
    g.add(tube(THREE, [new THREE.Vector3(Math.cos(yaw) * 0.02, y0, Math.sin(yaw) * 0.02), new THREE.Vector3(Math.cos(yaw) * r * 0.3, y0 + h * 0.6, Math.sin(yaw) * r * 0.3), end], (sp.petR ?? 0.009) * s, sp.trunk ? M.wood : M.stem, 0.006 * s));
    const elev = (sp.elevMin ?? 0.15) + R() * ((sp.elevMax ?? 0.75) - (sp.elevMin ?? 0.15));
    placements.push(leafMatrix(THREE, end, dirFrom(THREE, yaw + (R() - 0.5) * 0.4, elev), (R() - 0.5) * 0.4, 0.8 + R() * 0.35));
    heads.push({ end, yaw });
  }
  leafSet(THREE, g, { shape: sp.shape || 'heart', len: (sp.len ?? 0.3 * s) * 1.45, wid: (sp.wid ?? 0.24 * s) * 1.45, bend: sp.bend ?? -0.25, fold: sp.fold ?? 0.12, offset: sp.shape === 'heart' || sp.shape === 'arrow' ? -0.12 : 0, rows: 16, cols: 8 }, sp.colors, placements, M.glossy);
  if (sp.spathe) {
    // fleur en spathe (anthurium rouge, spathiphyllum blanc) + spadice
    const ms = [];
    const sd = [];
    for (let i = 0; i < (sp.spathe.n ?? 3); i++) {
      const yaw = R() * Math.PI * 2;
      const pos = new THREE.Vector3(Math.cos(yaw) * W * 0.25, y0 + H * (0.75 + R() * 0.2), Math.sin(yaw) * W * 0.25);
      g.add(tube(THREE, [new THREE.Vector3(0, y0, 0), new THREE.Vector3(pos.x * 0.5, (y0 + pos.y) / 2, pos.z * 0.5), pos], 0.006 * s, M.stem));
      ms.push(leafMatrix(THREE, pos, dirFrom(THREE, yaw, sp.spathe.up ? 1.25 : 0.55), 0, 1));
      sd.push(new THREE.Matrix4().compose(pos.clone().add(new THREE.Vector3(0, 0.03 * s, 0)), new THREE.Quaternion().setFromUnitVectors(UP(THREE), dirFrom(THREE, yaw, 1.1)), new THREE.Vector3(1, 1, 1)));
    }
    g.add(instanced(THREE, leafGeometry(THREE, { shape: sp.spathe.up ? 'lanceolate' : 'heart', len: 0.14 * s, wid: 0.1 * s, bend: 0.25, fold: 0.25, color: PAT.solid(sp.spathe.color), offset: sp.spathe.up ? 0 : -0.1 }), M.glossy, ms));
    g.add(instanced(THREE, new THREE.CylinderGeometry(0.008 * s, 0.012 * s, 0.07 * s, 8).translate(0, 0.035 * s, 0), new THREE.MeshStandardMaterial({ color: sp.spathe.spadix || '#f2d24b', roughness: 0.7 }), sd));
  }
  if (sp.flower) addFlowers(THREE, g, R, heads.slice(0, 2).map(({ end, yaw }) => ({ pos: end.clone().add(new THREE.Vector3(0, 0.1 * s, 0)), dir: dirFrom(THREE, yaw, 0.6), size: (sp.flower.size ?? 0.1) * s })), sp.flower);
}

function herb(THREE, g, R, ctx, sp) {
  // aiguilles (romarin, lavande, thym)
  const { y0, H, W, s, M } = ctx;
  const n = sp.count ?? 220;
  const ms = [];
  const spikes = [];
  for (let i = 0; i < n; i++) {
    const yaw = R() * Math.PI * 2;
    const ph = 0.3 + R() * 1.1;
    const rr = 0.3 + R() * 0.7;
    const pos = new THREE.Vector3(Math.cos(ph) * Math.cos(yaw) * W * rr, y0 + H * 0.15 + Math.sin(ph) * H * 0.55 * rr, Math.cos(ph) * Math.sin(yaw) * W * rr);
    ms.push(leafMatrix(THREE, pos, pos.clone().sub(new THREE.Vector3(0, y0, 0)).normalize().lerp(UP(THREE), 0.5).normalize(), R() * 3, 0.8 + R() * 0.4));
  }
  for (let i = 0; i < 9; i++) {
    const p = ms[i * 7 % ms.length];
    const pos = new THREE.Vector3().setFromMatrixPosition(p);
    g.add(tube(THREE, [new THREE.Vector3(0, y0, 0), new THREE.Vector3(pos.x * 0.5, (y0 + pos.y) / 2, pos.z * 0.5), pos], 0.006 * s, M.wood, 0.003 * s));
  }
  leafSet(THREE, g, { shape: 'needle', len: sp.len ?? 0.06 * s, wid: sp.wid ?? 0.008 * s, bend: -0.1, fold: 0.4, rows: 4, cols: 2 }, sp.colors, ms, M.leaf);
  if (sp.spikes) {
    for (let i = 0; i < sp.spikes.n; i++) {
      const yaw = R() * Math.PI * 2;
      const base = new THREE.Vector3(Math.cos(yaw) * W * 0.3 * R(), y0 + H * 0.3, Math.sin(yaw) * W * 0.3 * R());
      const top = base.clone().add(dirFrom(THREE, yaw, 1.2 + R() * 0.25).multiplyScalar(H * 0.9));
      g.add(tube(THREE, [base, base.clone().lerp(top, 0.5), top], 0.004 * s, M.stem));
      for (let j = 0; j < 14; j++) {
        const p = base.clone().lerp(top, 0.65 + (j / 14) * 0.35).add(new THREE.Vector3((R() - 0.5) * 0.02 * s, 0, (R() - 0.5) * 0.02 * s));
        spikes.push(new THREE.Matrix4().compose(p, new THREE.Quaternion(), new THREE.Vector3(1, 1, 1).multiplyScalar((sp.spikes.size ?? 0.012) * s)));
      }
    }
    g.add(instanced(THREE, new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ color: sp.spikes.color, roughness: 0.7 }), spikes));
  }
  if (sp.flower) {
    // fleurs au bout de longues tiges fines (cosmos, bleuet)
    const f = sp.flower;
    const list = [];
    for (let i = 0; i < (f.heads ?? 6); i++) {
      const yaw = R() * Math.PI * 2;
      const tip = new THREE.Vector3(Math.cos(yaw) * W * (0.3 + R() * 0.5), y0 + H * (0.8 + R() * 0.35), Math.sin(yaw) * W * (0.3 + R() * 0.5));
      g.add(tube(THREE, [new THREE.Vector3(0, y0, 0), new THREE.Vector3(tip.x * 0.4, y0 + (tip.y - y0) * 0.6, tip.z * 0.4), tip], 0.005 * s, M.stem));
      list.push({ pos: tip, dir: new THREE.Vector3(tip.x, 0.7, tip.z).normalize(), size: (f.size ?? 0.08) * s });
    }
    addFlowers(THREE, g, R, list, f);
  }
}

function bamboo(THREE, g, R, ctx, sp) {
  const { y0, H, s, M } = ctx;
  const mat = new THREE.MeshPhysicalMaterial({ color: '#6aa84f', roughness: 0.35, clearcoat: 0.5 });
  const placements = [];
  for (let i = 0; i < (sp.stalks ?? 3); i++) {
    const a = (i / (sp.stalks ?? 3)) * Math.PI * 2;
    const h = H * (0.6 + i * 0.18);
    const x = Math.cos(a) * 0.05 * s, z = Math.sin(a) * 0.05 * s;
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.018 * s, 0.02 * s, h, 12).translate(0, h / 2, 0), mat);
    stalk.position.set(x, y0 - 0.01, z);
    stalk.castShadow = true;
    g.add(stalk);
    for (let k = 1; k < 4; k++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.02 * s, 0.004 * s, 6, 16).rotateX(Math.PI / 2), mat);
      ring.position.set(x, y0 + (h * k) / 4, z);
      g.add(ring);
    }
    for (let l = 0; l < 6; l++) placements.push(leafMatrix(THREE, new THREE.Vector3(x, y0 + h, z), dirFrom(THREE, R() * Math.PI * 2, 0.5 + R() * 0.7), 0, 0.8 + R() * 0.3));
  }
  leafSet(THREE, g, { shape: 'lanceolate', len: 0.2 * s, wid: 0.05 * s, bend: -0.3 }, sp.colors, placements, M.glossy);
}

function orchid(THREE, g, R, ctx, sp) {
  const { y0, H, s, M } = ctx;
  const leaves = [];
  for (let i = 0; i < 5; i++) leaves.push(leafMatrix(THREE, new THREE.Vector3(0, y0 + 0.01, 0), dirFrom(THREE, i * 1.3, 0.35 + R() * 0.25), 0, 1));
  leafSet(THREE, g, { shape: 'round', len: 0.26 * s, wid: 0.13 * s, bend: -0.25, fold: 0.15 }, [PAT.solid('#2f6b35')], leaves, M.glossy);
  const top = new THREE.Vector3(0.16 * s, y0 + H * 1.1, 0);
  const pts = [new THREE.Vector3(0, y0, 0), new THREE.Vector3(0.02 * s, y0 + H * 0.6, 0), new THREE.Vector3(0.05 * s, y0 + H * 0.95, 0), top.clone().add(new THREE.Vector3(0.12 * s, -0.08 * s, 0))];
  g.add(tube(THREE, pts, 0.005 * s, new THREE.MeshStandardMaterial({ color: '#5a4a2a', roughness: 0.7 })));
  const curve = new THREE.CatmullRomCurve3(pts);
  const list = [];
  for (let i = 0; i < 6; i++) {
    const p = curve.getPointAt(0.5 + i * 0.09);
    list.push({ pos: p.clone().add(new THREE.Vector3(0, -0.03 * s, 0.03 * s)), dir: new THREE.Vector3(0.3 * Math.cos(i * 2.1), -0.05, 1).normalize(), size: 0.17 * s });
  }
  addFlowers(THREE, g, R, list, { ...sp.flower, scale: 1, petals: 5, shape: 'round', petalLen: 0.5, petalWid: 0.45, centerColor: '#e2b23b', centerSize: 0.1 });
}

function caudex(THREE, g, R, ctx, sp) {
  // rose du désert : tronc renflé
  const { y0, H, s } = ctx;
  const pts = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    pts.push(new THREE.Vector2(0.001 + (0.14 * Math.sin(Math.PI * (0.15 + t * 0.85)) ** 1.5 + 0.03) * s * (1 - t * 0.6), t * H * 0.55));
  }
  const trunk = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), new THREE.MeshStandardMaterial({ color: '#9b8a72', roughness: 0.85 }));
  trunk.position.y = y0 - 0.03;
  trunk.castShadow = true;
  g.add(trunk);
  tree(THREE, g, R, { ...ctx, y0: y0 + H * 0.4, H: H * 0.6 }, { ...sp, trunk: 0.05, trunkR: 0.02, branches: 4 });
}

function climber(THREE, g, R, ctx, sp) {
  // plante grimpante sur un arceau (jasmin, bougainvillier) ou un tuteur (pothos)
  const { y0, H, W, s, M } = ctx;
  const hoopH = H * 1.15;
  const hoopW = Math.max(W * 0.75, 0.35);
  const support = new THREE.MeshStandardMaterial({ color: sp.stake ? 0x8a6a42 : 0x6f6a60, roughness: sp.stake ? 0.9 : 0.4, metalness: sp.stake ? 0 : 0.5 });
  let path;
  if (sp.stake) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, hoopH, 10).translate(0, hoopH / 2, 0), support);
    pole.position.y = y0 - 0.02;
    pole.castShadow = true;
    g.add(pole);
    path = (t) => new THREE.Vector3(Math.cos(t * 14) * 0.05, y0 + t * hoopH * 0.95, Math.sin(t * 14) * 0.05);
  } else {
    // arceau en demi-cercle étiré
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const a = Math.PI * (i / 24);
      pts.push(new THREE.Vector3(-Math.cos(a) * hoopW, y0 - 0.02 + Math.sin(a) * hoopH, 0));
    }
    g.add(tube(THREE, pts, 0.008 * s, support));
    const curve = new THREE.CatmullRomCurve3(pts);
    path = (t) => curve.getPointAt(t);
  }
  const placements = [];
  const flowers = [];
  const vines = sp.stake ? 2 : 3;
  for (let v = 0; v < vines; v++) {
    const pts = [];
    for (let i = 0; i <= 30; i++) {
      const t = i / 30;
      const p = path(sp.stake ? t : Math.min(1, t * (0.55 + v * 0.22)));
      pts.push(p.add(new THREE.Vector3(Math.sin(t * 25 + v) * 0.03, 0, Math.cos(t * 25 + v) * 0.03)));
    }
    g.add(tube(THREE, pts, 0.006 * s, M.stem, 0.003 * s));
    const curve = new THREE.CatmullRomCurve3(pts);
    const n = sp.perVine ?? 22;
    for (let i = 1; i <= n; i++) {
      const t = i / (n + 1);
      const p = curve.getPointAt(t);
      const out = new THREE.Vector3(R() - 0.5, 0.4 + R() * 0.5, (R() - 0.5) * 1.6).normalize();
      placements.push(leafMatrix(THREE, p, out, R() * 2, 0.8 + R() * 0.4));
      if (sp.flower && i % 3 === 0) flowers.push({ pos: p.clone().addScaledVector(out, 0.03), dir: new THREE.Vector3(R() - 0.5, 0.5, 1).normalize(), size: (sp.flower.size ?? 0.06) * s });
    }
  }
  leafSet(THREE, g, { shape: sp.shape === 'needle' ? 'ovate' : sp.shape || 'ovate', len: (sp.len ?? 0.08 * s) * 1.4, wid: (sp.wid ?? 0.04 * s) * 1.4, bend: -0.25, fold: 0.2, offset: sp.shape === 'heart' ? -0.12 : 0 }, sp.colors, placements, sp.glossy ? M.glossy : M.leaf);
  if (sp.flower) {
    const f = sp.flower;
    const list = f.cluster ? flowers.flatMap((fl) => clusterPoints(THREE, R, fl.pos, fl.dir, Math.min(4, f.cluster), 0.03 * s, (f.size ?? 0.05) * s)) : flowers;
    addFlowers(THREE, g, R, list, f);
  }
}

// ======================================================================
// Catalogue : quelle forme pour quelle plante
// ======================================================================
const G = '#3f7d3a';
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const SPECS = [
  [/croton.*petra/, { type: 'bush', shape: 'ovate', len: 0.2, wid: 0.1, count: 45, glossy: true, colors: [PAT.veins('#2f6b2a', '#e8c43a'), PAT.veins('#e0a326', '#c0392b'), PAT.edge('#c8452b', '#2f6b2a', 0.8), PAT.veins('#d9b22f', '#3c7a32')] }],
  [/croton.*mammy/, { type: 'bush', shape: 'lanceolate', len: 0.18, wid: 0.05, count: 60, bend: -0.5, fold: 0.6, glossy: true, colors: [PAT.veins('#8c1f2a', '#e8a23a'), PAT.veins('#2f5a2a', '#c8302c'), PAT.edge('#c8452b', '#3a2a1a', 0.75)] }],
  [/croton.*zanzibar/, { type: 'bush', shape: 'strap', len: 0.24, wid: 0.022, count: 90, bend: -0.45, colors: [PAT.solid('#c8452b'), PAT.solid('#e8b23a'), PAT.solid('#2f6b2a'), PAT.solid('#a8243a')] }],
  // Gold Dust (comme la photo d'Elyes) : tiges dressées, grandes feuilles ovales vert foncé brillant mouchetées de jaune
  [/croton/, { type: 'stems', stems: 5, perStem: 16, shape: 'elliptic', len: 0.27, wid: 0.125, bend: -0.32, fold: 0.08, spread: 1.3, rows: 22, cols: 10, glossy: true, h: 1.55,
    colors: [PAT.dots('#1d5426', '#f2d23a', 0.72, 0), PAT.dots('#22602c', '#f5dc4a', 0.66, 7), PAT.dots('#2a6a30', '#e8c93a', 0.78, 13)] }],
  [/coleus.*lime/, { type: 'bush', shape: 'ovate', len: 0.13, wid: 0.09, count: 60, colors: [PAT.twoTone('#9cc23c', '#b8327a', '#c9e05a', 0.25), PAT.center('#a8c84a', '#c8402a', 0.15)] }],
  [/coleus.*pourpre/, { type: 'bush', shape: 'ovate', len: 0.13, wid: 0.09, count: 60, colors: [PAT.edge('#3c1028', '#6a1f45', 0.85), PAT.solid('#4a1430')] }],
  [/coleus/, { type: 'bush', shape: 'ovate', len: 0.13, wid: 0.09, count: 60, colors: [PAT.twoTone('#7a1f4a', '#b8327a', '#a6c84a'), PAT.twoTone('#5c1a3c', '#d14a8b', '#9bc23c'), PAT.edge('#8c2050', '#c9d94a', 0.78)] }],
  [/sansevieria|langue de belle/, { type: 'sword', count: 11, len: 1, wid: 0.12, colors: [PAT.edge('#2c5a33', '#d8c84a', 0.82)], pat: 'sansevieria' }],
  [/geranium rosat|aterchia/, { type: 'bush', shape: 'round', len: 0.09, wid: 0.09, count: 80, colors: [PAT.solid('#6c9a4a'), PAT.solid('#5d8a40')] }],
  [/geranium/, { type: 'bush', shape: 'round', len: 0.1, wid: 0.11, count: 45, fold: 0.1, colors: [PAT.veins('#3f7a35', '#5b3a2a'), PAT.solid('#4a8a3c')], flower: { color: '#e23b3b', cluster: 9, heads: 5, size: 0.045, petals: 5, shape: 'round', centerColor: '#f2e3b3', centerSize: 0.08 } }],
  [/euphorbia milii/, { type: 'tree', trunk: 0.3, branches: 5, count: 40, shape: 'ovate', len: 0.05, wid: 0.025, colors: [PAT.solid('#3d7a34')], flower: { color: '#f5f1e8', colorBase: '#e9e2cf', petals: 2, shape: 'round', size: 0.11, centerColor: '#e7c84d', centerSize: 0.15 } }],
  [/portulacaria|jade nain/, { type: 'tree', trunk: 0.3, branches: 7, count: 240, shape: 'round', len: 0.045, wid: 0.038, fold: 0.6, spread: 0.11, colors: [PAT.solid('#4c8a3a'), PAT.solid('#5c9a45')] }],
  [/arbre de jade|crassula/, { type: 'tree', trunk: 0.35, branches: 5, count: 70, thick: 1.6, shape: 'round', len: 0.06, wid: 0.045, fold: 0.6, colors: [PAT.edge('#3f7a3a', '#b5473a', 0.85)] }],
  [/jasmin/, { type: 'bush', shape: 'ovate', len: 0.06, wid: 0.03, count: 140, colors: [PAT.solid('#2f6b2f'), PAT.solid('#3c7a35')], flower: { color: '#ffffff', colorBase: '#f2ecf5', petals: 5, heads: 14, size: 0.05, shape: 'lanceolate', petalWid: 0.25, centerColor: '#f0e6c8', centerSize: 0.06 } }],
  [/aloe/, { type: 'rosette', rings: 3, perRing: 4, shape: 'lanceolate', len: 0.55, wid: 0.075, fold: 0.6, elevIn: 1.35, elevOut: 0.75, bend: -0.15, colors: [PAT.spots('#6d9a6a', '#d7e2c8', 0.82)] }],
  [/agave/, { type: 'rosette', rings: 3, perRing: 5, shape: 'lanceolate', len: 0.5, wid: 0.11, fold: 0.5, elevIn: 1.3, elevOut: 0.45, bend: -0.05, colors: [PAT.edge('#7fa3a0', '#d9c776', 0.9)] }],
  [/echeveria/, { type: 'rosette', lift: 0.04, rings: 4, perRing: 6, shape: 'round', len: 0.17, wid: 0.12, fold: 0.5, elevIn: 1.2, elevOut: 0.5, bend: 0.15, colors: [PAT.tip('#8fb3b0', '#d08a9a')] }],
  [/haworthia/, { type: 'rosette', lift: 0.03, rings: 3, perRing: 5, shape: 'lanceolate', len: 0.17, wid: 0.035, fold: 0.6, elevIn: 1.25, elevOut: 0.7, colors: [PAT.bands('#2f5a36', '#e8eee0')] }],
  [/sedum/, { type: 'rosette', lift: 0.03, rings: 2, perRing: 6, shape: 'round', len: 0.08, wid: 0.06, elevIn: 1.0, elevOut: 0.4, cluster: 5, colors: [PAT.tip('#79a95a', '#c8a14a')] }],
  [/^cactus|cereus|cactus/, { type: 'cactus', ribs: 9, arms: 2, color: '#4f8a3c' }],
  [/hibiscus/, { type: 'bush', shape: 'ovate', len: 0.12, wid: 0.07, count: 60, glossy: true, colors: [PAT.solid('#2e6b2c'), PAT.solid('#3b7c35')], flower: { kind: 'cup', color: '#e8262f', colorBase: '#b3121c', petals: 5, heads: 4, size: 0.2, shape: 'round', petalWid: 0.6, centerColor: '#f2d34a', centerSize: 0.08 } }],
  [/bougainvill/, { type: 'bush', shape: 'ovate', len: 0.08, wid: 0.05, count: 70, colors: [PAT.solid('#3a7633')], flower: { color: '#d4278a', petals: 3, heads: 9, cluster: 4, size: 0.06, shape: 'heart', petalWid: 0.7, centerColor: '#f5f0d8', centerSize: 0.07 } }],
  [/pothos|scindapsus/, { type: 'trailing', vines: 6, perVine: 9, shape: 'heart', len: 0.1, wid: 0.08, colors: [PAT.spots('#3e7d34', '#e8d65a', 0.8), PAT.solid('#3a7a32')] }],
  [/kalanchoe/, { type: 'bush', shape: 'round', len: 0.09, wid: 0.08, count: 30, fold: 0.4, lift: 0.25, glossy: true, colors: [PAT.solid('#2f6b2c')], flower: { color: '#f2552a', petals: 4, heads: 7, cluster: 9, size: 0.05, shape: 'round', centerColor: '#f2c94a', centerSize: 0.08 } }],
  [/\brosier\b/, { type: 'bush', shape: 'ovate', len: 0.07, wid: 0.045, count: 70, colors: [PAT.solid('#2f5f2c'), PAT.solid('#3a6d33')], flower: { kind: 'rose', color: '#c8102e', colorBase: '#8c0a20', heads: 5, size: 0.12, shape: 'round', petalWid: 0.75, center: false } }],
  [/lavande/, { type: 'herb', count: 200, len: 0.07, colors: [PAT.solid('#8ea889'), PAT.solid('#9fb79a')], spikes: { n: 14, color: '#7b5bb8' } }],
  [/romarin/, { type: 'herb', count: 260, len: 0.05, colors: [PAT.solid('#3f5f3a'), PAT.solid('#55734d')] }],
  [/thym/, { type: 'herb', count: 220, len: 0.025, wid: 0.01, colors: [PAT.solid('#5f7d52')] }],
  [/basilic/, { type: 'bush', shape: 'ovate', len: 0.07, wid: 0.05, count: 70, fold: 0.35, glossy: true, colors: [PAT.solid('#4f9a3a'), PAT.solid('#5aab43')] }],
  [/menthe/, { type: 'bush', shape: 'ovate', len: 0.06, wid: 0.04, count: 90, colors: [PAT.veins('#4a8f3c', '#6aac55')] }],
  [/zamioculcas|\bzz\b/, { type: 'fronds', fronds: 7, elevMin: 1.15, elevMax: 1.45, arch: 0.05, leaflets: 7, shape: 'ovate', len: 0.09, wid: 0.045, glossy: true, start: 0.35, forward: 0.9, lift: 0.3, taper: false, stemR: 0.014, colors: [PAT.solid('#1f5a2a')] }],
  [/spathiphyllum|fleur de lune/, { type: 'bigLeaf', leaves: 15, shape: 'lanceolate', len: 0.28, wid: 0.11, elevMin: 0.5, elevMax: 1.1, colors: [PAT.solid('#24602e')], spathe: { color: '#fbfaf3', up: true, n: 3, spadix: '#efe6c2' } }],
  [/monstera/, { type: 'bigLeaf', leaves: 8, shape: 'heart', len: 0.42, wid: 0.4, elevMin: 0.2, elevMax: 0.6, colors: [PAT.veins('#1f5a2a', '#2c6e34')] }],
  [/ficus elastica|caoutchouc/, { type: 'bigLeaf', leaves: 8, shape: 'ovate', len: 0.24, wid: 0.12, tall: 0.6, petR: 0.012, trunk: true, elevMin: 0.3, elevMax: 1, colors: [PAT.center('#2b3b2a', '#7a2e3a', 0.04), PAT.solid('#2f4a2c')] }],
  [/ficus lyrata/, { type: 'bigLeaf', leaves: 8, shape: 'paddle', len: 0.28, wid: 0.2, tall: 0.6, trunk: true, elevMin: 0.2, elevMax: 0.8, colors: [PAT.veins('#2d5f2a', '#8fb06a')] }],
  [/ficus benjamina|bonsai|ficus ginseng/, { type: 'tree', trunk: 0.35, branches: 6, count: 180, shape: 'ovate', len: 0.07, wid: 0.035, thick: 2, colors: [PAT.solid('#2f6b2f'), PAT.solid('#3b7a35')] }],
  // ---- fleurs annuelles (non vivaces) ----
  [/zinnia/, { type: 'bush', shape: 'ovate', len: 0.08, wid: 0.035, count: 50, lift: 0.15, colors: [PAT.solid('#3f7a35')], flower: { stalks: true, color: '#e8453a', colorBase: '#b8262a', petals: 18, heads: 6, size: 0.11, shape: 'round', petalWid: 0.32, centerColor: '#d9a12a', centerSize: 0.14 } }],
  [/cosmos/, { type: 'herb', count: 160, len: 0.08, colors: [PAT.solid('#5c9a45'), PAT.solid('#4c8a3a')], h: 1.3, flower: { stalks: true, color: '#e86aa6', colorBase: '#c94f8a', petals: 8, heads: 8, size: 0.1, shape: 'round', petalWid: 0.55, centerColor: '#f2c33a', centerSize: 0.1 } }],
  [/tagete|d.inde/, { type: 'bush', shape: 'lanceolate', len: 0.06, wid: 0.02, count: 90, lift: 0.1, colors: [PAT.solid('#2f6b2a')], flower: { color: '#f28a1a', colorBase: '#c0392b', petals: 16, heads: 10, size: 0.07, shape: 'round', petalWid: 0.35, centerColor: '#e8a23a' } }],
  [/tournesol|helianthus/, { type: 'bush', shape: 'heart', len: 0.13, wid: 0.11, count: 14, lift: 0.1, upright: 0.1, h: 1.3, colors: [PAT.solid('#3f7a35')], flower: { stalks: true, color: '#f5c518', colorBase: '#e0a010', petals: 22, heads: 1, size: 0.34, shape: 'lanceolate', petalWid: 0.22, centerColor: '#4a2c14', centerSize: 0.3 } }],
  [/celosie|celosia/, { type: 'bush', shape: 'lanceolate', len: 0.09, wid: 0.03, count: 40, lift: 0.1, colors: [PAT.solid('#3f7a35')], flower: { cluster: 16, clusterR: 0.07, color: '#e0262f', colorBase: '#b3121c', heads: 6, size: 0.05, petals: 5, shape: 'lanceolate', petalWid: 0.4, center: false } }],
  [/gomphrena|amarantine/, { type: 'bush', shape: 'ovate', len: 0.05, wid: 0.025, count: 60, lift: 0.1, colors: [PAT.solid('#4c8a3a')], flower: { stalks: true, kind: 'rose', color: '#a2309a', colorBase: '#7a1f75', heads: 12, size: 0.04, shape: 'round', petalWid: 0.7, center: false } }],
  [/impatien/, { type: 'bush', shape: 'ovate', len: 0.06, wid: 0.035, count: 80, lift: 0.08, colors: [PAT.solid('#3f7a35')], flower: { color: '#f0508a', colorBase: '#d93a72', petals: 5, heads: 16, size: 0.07, shape: 'round', petalWid: 0.8, centerColor: '#ffffff', centerSize: 0.06 } }],
  [/souci|calendula/, { type: 'bush', shape: 'paddle', len: 0.08, wid: 0.03, count: 50, lift: 0.1, colors: [PAT.solid('#5a8f45')], flower: { stalks: true, color: '#f39c1a', colorBase: '#e8761a', petals: 20, heads: 6, size: 0.08, shape: 'lanceolate', petalWid: 0.25, centerColor: '#a8580f', centerSize: 0.12 } }],
  [/pensee|viola/, { type: 'bush', shape: 'ovate', len: 0.05, wid: 0.035, count: 40, lift: 0.05, colors: [PAT.solid('#2f6b2a')], flower: { color: '#6a35a8', colorBase: '#3a1a66', petals: 5, heads: 7, size: 0.1, shape: 'round', petalWid: 0.9, centerColor: '#f2d23a', centerSize: 0.05 } }],
  [/muflier|antirrhinum/, { type: 'herb', count: 90, len: 0.07, wid: 0.016, colors: [PAT.solid('#3f7a35')], spikes: { n: 7, color: '#e83a6a', size: 0.022 } }],
  [/alysse|lobularia/, { type: 'bush', shape: 'lanceolate', len: 0.04, wid: 0.012, count: 90, lift: 0.02, colors: [PAT.solid('#4c8a3a')], flower: { cluster: 8, clusterR: 0.04, color: '#ffffff', colorBase: '#f2ecf5', heads: 16, size: 0.032, petals: 4, shape: 'round', petalWid: 0.8, centerColor: '#e8d8a0' } }],
  [/pois de senteur|lathyrus/, { type: 'climber', shape: 'ovate', len: 0.06, wid: 0.03, colors: [PAT.solid('#5a8f55')], flower: { kind: 'cup', color: '#d77fb8', colorBase: '#a8508a', petals: 5, size: 0.06, shape: 'round', petalWid: 0.8, center: false } }],
  [/capucine|tropaeolum/, { type: 'trailing', vines: 6, perVine: 8, shape: 'round', len: 0.07, wid: 0.07, drop: 0.3, colors: [PAT.solid('#5a9a45'), PAT.solid('#4c8a3a')], flower: { kind: 'trumpet', color: '#f07a1a', colorBase: '#d9461a', petals: 5, heads: 7, size: 0.08, shape: 'round', petalWid: 0.8 } }],
  [/giroflee|matthiola/, { type: 'herb', count: 80, len: 0.08, wid: 0.02, colors: [PAT.solid('#8fa39a'), PAT.solid('#9fb3a8')], spikes: { n: 6, color: '#a35fc2', size: 0.024 } }],
  [/bleuet|centaurea/, { type: 'herb', count: 120, len: 0.08, colors: [PAT.solid('#7f9e85')], h: 1.2, flower: { stalks: true, color: '#2f5fd0', colorBase: '#1f3f9a', petals: 10, heads: 8, size: 0.07, shape: 'lanceolate', petalWid: 0.35, centerColor: '#1f2f7a', centerSize: 0.1 } }],
  [/lobelia/, { type: 'bush', shape: 'ovate', len: 0.025, wid: 0.012, count: 120, lift: 0.02, colors: [PAT.solid('#3f7a35')], flower: { color: '#2a4fd6', colorBase: '#1f3aa8', petals: 5, heads: 30, size: 0.035, shape: 'round', petalWid: 0.8, centerColor: '#ffffff', centerSize: 0.05 } }],
  [/gazania/, { type: 'bush', shape: 'lanceolate', len: 0.12, wid: 0.03, count: 40, lift: 0.1, colors: [PAT.center('#4a6b45', '#c9d1c0', 0.1)], flower: { color: '#f39c1f', colorBase: '#c0392b', petals: 14, heads: 4, size: 0.09, shape: 'lanceolate', petalWid: 0.25, centerColor: '#4a2c14' } }],
  [/petunia/, { type: 'bush', shape: 'ovate', len: 0.06, wid: 0.04, count: 60, lift: 0.2, colors: [PAT.solid('#4a8a3c')], flower: { kind: 'trumpet', color: '#9b3fbf', colorBase: '#6a1f8a', petals: 5, heads: 9, size: 0.09, shape: 'round', petalWid: 0.8 } }],
  [/pourpier|portulaca/, { type: 'bush', shape: 'needle', len: 0.05, wid: 0.012, count: 120, lift: 0.05, colors: [PAT.solid('#5a9a40')], flower: { color: '#ff4f7b', petals: 5, heads: 9, size: 0.06, shape: 'round', petalWid: 0.8, centerColor: '#f5d24a' } }],
  [/oeillet|dianthus/, { type: 'herb', count: 120, len: 0.09, wid: 0.01, colors: [PAT.solid('#7a9f93')], spikes: null }],
  [/gerbera/, { type: 'bush', shape: 'ovate', len: 0.15, wid: 0.08, count: 18, lift: 0.05, upright: 0.05, colors: [PAT.solid('#3d7a35')], flower: { stalks: true, color: '#ff5a36', petals: 22, heads: 3, size: 0.13, shape: 'lanceolate', petalWid: 0.18, centerColor: '#3a2a14', centerSize: 0.16 } }],
  [/chrysanth/, { type: 'bush', shape: 'ovate', len: 0.06, wid: 0.04, count: 70, colors: [PAT.solid('#3f6b35')], flower: { color: '#f2b51f', petals: 18, heads: 12, size: 0.07, shape: 'lanceolate', petalWid: 0.2, centerColor: '#c98a1a' } }],
  [/cyclamen/, { type: 'bush', shape: 'heart', len: 0.09, wid: 0.09, count: 20, lift: 0.05, upright: 0.1, colors: [PAT.center('#2f5a2f', '#9fb59a', 0.35)], flower: { stalks: true, heads: 6, color: '#e0306a', petals: 5, size: 0.08, shape: 'lanceolate', petalWid: 0.35, center: false, bend: 0.6 } }],
  [/orchidee|phalaenopsis/, { type: 'orchid', flower: { color: '#f6f1f8', colorBase: '#e7c6e3' } }],
  [/anthurium/, { type: 'bigLeaf', leaves: 7, shape: 'heart', len: 0.2, wid: 0.15, elevMin: 0.3, elevMax: 0.8, colors: [PAT.solid('#1f5a2a')], spathe: { color: '#d4102a', n: 3, spadix: '#f2d24b' } }],
  [/begonia/, { type: 'bush', shape: 'heart', len: 0.08, wid: 0.07, count: 45, glossy: true, colors: [PAT.solid('#3a6b35'), PAT.edge('#3a6b35', '#8a2a2a', 0.85)], flower: { color: '#ff6f8a', petals: 4, heads: 8, size: 0.05, shape: 'round', centerColor: '#f5d24a' } }],
  [/gardenia/, { type: 'bush', shape: 'ovate', len: 0.09, wid: 0.045, count: 80, glossy: true, colors: [PAT.solid('#1f4f25'), PAT.solid('#2a5f2e')], flower: { kind: 'rose', color: '#fff6dc', colorBase: '#e9dfbf', heads: 7, size: 0.12, shape: 'round', petalWid: 0.7, center: false } }],
  [/laurier/, { type: 'bush', shape: 'lanceolate', len: 0.15, wid: 0.025, count: 90, upright: 0.5, colors: [PAT.solid('#3d5f3a')], flower: { color: '#f08ab0', petals: 5, heads: 6, cluster: 4, size: 0.055, shape: 'round', centerColor: '#f7e1ea' } }],
  [/plumbago/, { type: 'bush', shape: 'ovate', len: 0.07, wid: 0.035, count: 80, colors: [PAT.solid('#4f8a45')], flower: { color: '#8fb3ea', petals: 5, heads: 7, cluster: 5, size: 0.04, shape: 'round', centerColor: '#6c8fd0' } }],
  [/agl[ao]onema/, { type: 'bigLeaf', leaves: 9, shape: 'lanceolate', len: 0.22, wid: 0.09, tall: 0.3, elevMin: 0.4, elevMax: 1, colors: [PAT.center('#2f5a3a', '#c9d4c0', 0.45), PAT.edge('#d9a0a8', '#2f6b3a', 0.7)] }],
  [/oiseau de paradis|strelitzia/, { type: 'bigLeaf', leaves: 6, shape: 'paddle', len: 0.3, wid: 0.14, tall: 0.6, elevMin: 0.9, elevMax: 1.3, colors: [PAT.veins('#3d6b55', '#7fa08f')], flower: { color: '#ff8a1f', colorBase: '#3a55b8', petals: 4, shape: 'lanceolate', petalWid: 0.2, size: 0.12, center: false } }],
  [/calathea/, { type: 'bigLeaf', leaves: 9, shape: 'ovate', len: 0.18, wid: 0.11, tall: 0.35, elevMin: 0.6, elevMax: 1.2, colors: [PAT.veins('#2f5a3a', '#9fbf8a')] }],
  [/philodendron/, { type: 'bigLeaf', leaves: 8, shape: 'heart', len: 0.18, wid: 0.15, elevMin: 0.2, elevMax: 0.7, colors: [PAT.solid('#2e6b2f')] }],
  [/araignee|chlorophytum/, { type: 'sword', count: 26, len: 0.85, wid: 0.035, elevMin: 0.35, elevMax: 1.05, bend: -0.6, fold: 0.15, colors: [PAT.center('#4a8a3c', '#f2f2df', 0.3)] }],
  [/lierre|hedera/, { type: 'trailing', vines: 7, perVine: 11, shape: 'heart', len: 0.07, wid: 0.07, drop: 0.55, colors: [PAT.veins('#1f4a24', '#7aa06a')] }],
  [/dieffenbachia/, { type: 'bigLeaf', leaves: 8, shape: 'ovate', len: 0.26, wid: 0.13, tall: 0.55, trunk: true, petR: 0.014, elevMin: 0.3, elevMax: 0.9, colors: [PAT.center('#2f6b35', '#e7eac8', 0.55)] }],
  [/areca|palmier/, { type: 'fronds', fronds: 9, elevMin: 1.0, elevMax: 1.4, arch: 0.5, lenK: 1.05, leaflets: 16, shape: 'strap', len: 0.11, wid: 0.016, start: 0.2, forward: 0.4, lift: -0.1, colors: [PAT.solid('#5a9a3a'), PAT.solid('#4c8a32')] }],
  [/nid d|asplenium/, { type: 'rosette', rings: 2, perRing: 7, shape: 'lanceolate', len: 0.75, wid: 0.14, fold: 0.15, elevIn: 1.25, elevOut: 0.65, bend: -0.35, colors: [PAT.center('#6fb04a', '#3a6b2a', 0.04)] }],
  [/fougere|capillaire|pteris|nephrolepis|corne de cerf|asparagus/, { type: 'fronds', fronds: 18, elevMin: 0.6, elevMax: 1.3, arch: 0.6, lenK: 0.95, leaflets: 20, shape: 'ovate', len: 0.065, wid: 0.03, start: 0.1, forward: 0.3, lift: 0.05, colors: [PAT.solid('#4f9a3a'), PAT.solid('#5aa845')] }],
  [/pilea/, { type: 'bigLeaf', leaves: 14, shape: 'round', len: 0.08, wid: 0.08, tall: 0.5, petR: 0.004, elevMin: 0.2, elevMax: 0.9, colors: [PAT.solid('#4a8f3a')] }],
  [/peperomia/, { type: 'bush', shape: 'round', len: 0.07, wid: 0.06, count: 40, fold: 0.3, glossy: true, colors: [PAT.solid('#2f6b2f'), PAT.edge('#2f6b2f', '#d6d98a', 0.75)] }],
  [/dracaena marginata/, { type: 'tree', trunk: 0.75, branches: 3, count: 0, colors: [PAT.solid('#2f5a2a')], tufts: true }],
  [/yucca/, { type: 'tree', trunk: 0.55, branches: 2, count: 0, thick: 1.6, colors: [PAT.solid('#3f6f3a')], tufts: true }],
  [/schefflera/, { type: 'fronds', fronds: 13, elevMin: 0.7, elevMax: 1.25, arch: 0.25, leaflets: 3, start: 0.75, single: false, tipLeaf: true, shape: 'ovate', len: 0.13, wid: 0.055, glossy: true, colors: [PAT.solid('#2f6b2f'), PAT.spots('#2f6b2f', '#e2d66a', 0.7)] }],
  [/fittonia/, { type: 'bush', shape: 'ovate', len: 0.06, wid: 0.045, count: 50, lift: 0.1, colors: [PAT.veins('#2f6b35', '#f2f2ea'), PAT.veins('#2f6b35', '#ef9bb0')] }],
  [/tradescantia/, { type: 'trailing', vines: 7, perVine: 10, shape: 'ovate', len: 0.1, wid: 0.05, colors: [PAT.center('#5a2a6a', '#c9c3d9', 0.5)] }],
  [/alocasia/, { type: 'bigLeaf', leaves: 5, shape: 'arrow', len: 0.3, wid: 0.18, tall: 0.6, elevMin: 0.3, elevMax: 0.8, colors: [PAT.veins('#1a3d24', '#e6efe0')] }],
  [/bambou/, { type: 'bamboo', stalks: 3, colors: [PAT.solid('#4f9a3a')] }],
  [/rose du desert|adenium/, { type: 'caudex', count: 30, shape: 'lanceolate', len: 0.07, wid: 0.025, colors: [PAT.solid('#3d7a35')], flower: { kind: 'trumpet', color: '#e4407a', colorBase: '#f7e1ea', petals: 5, size: 0.1, shape: 'round', petalWid: 0.7 } }],
  [/poinsettia/, { type: 'bush', shape: 'ovate', len: 0.12, wid: 0.07, count: 40, colors: [PAT.veins('#2f5a2a', '#4c7a3f')], flower: { color: '#d41a2a', petals: 8, heads: 4, size: 0.16, shape: 'lanceolate', petalWid: 0.4, centerColor: '#e8c43a', centerSize: 0.05 } }],
  [/hortensia|hydrangea/, { type: 'bush', shape: 'ovate', len: 0.12, wid: 0.08, count: 40, colors: [PAT.solid('#3f7a35')], flower: { color: '#e77fb6', colorBase: '#c9a3e6', petals: 4, heads: 5, cluster: 30, clusterR: 0.17, size: 0.045, shape: 'round', petalWid: 0.9, center: false } }],
  [/azalee|rhododendron/, { type: 'bush', shape: 'ovate', len: 0.05, wid: 0.025, count: 90, colors: [PAT.solid('#2f5a2c')], flower: { kind: 'cup', color: '#f04f8a', petals: 5, heads: 18, size: 0.06, shape: 'round', petalWid: 0.7, centerColor: '#f7e1ea' } }],
  [/dipladenia|mandevilla/, { type: 'trailing', vines: 5, perVine: 8, shape: 'ovate', len: 0.08, wid: 0.045, drop: 0.3, colors: [PAT.solid('#2a5f2a')], flower: { kind: 'trumpet', color: '#e0233a', petals: 5, heads: 5, size: 0.08, shape: 'round', petalWid: 0.8 } }],
  [/citronnier/, { type: 'tree', trunk: 0.45, branches: 6, count: 110, shape: 'ovate', len: 0.07, wid: 0.035, colors: [PAT.solid('#2f6b2f'), PAT.solid('#3b7a35')], fruit: { color: '#f2d22e', size: 0.035 } }],
  [/bigaradier|oranger/, { type: 'tree', trunk: 0.45, branches: 6, count: 110, shape: 'ovate', len: 0.07, wid: 0.035, colors: [PAT.solid('#2f6b2f'), PAT.solid('#3b7a35')], fruit: { color: '#f08a1a', size: 0.035 } }],
  [/verveine|louiza/, { type: 'bush', shape: 'lanceolate', len: 0.09, wid: 0.025, count: 100, upright: 0.45, colors: [PAT.solid('#7aa84a')] }],
  [/lantana/, { type: 'bush', shape: 'ovate', len: 0.06, wid: 0.04, count: 80, colors: [PAT.solid('#3f6b35')], flower: { color: '#f5c22a', colorBase: '#e8452f', petals: 4, heads: 10, cluster: 7, size: 0.025, shape: 'round', centerColor: '#f2a13a' } }],
  [/pervenche|catharanthus/, { type: 'bush', shape: 'ovate', len: 0.07, wid: 0.035, count: 60, glossy: true, colors: [PAT.center('#2f6b2f', '#e9f0e0', 0.08)], flower: { color: '#f27aa8', petals: 5, heads: 10, size: 0.06, shape: 'round', petalWid: 0.8, centerColor: '#b3124a' } }],
  [/hoya/, { type: 'trailing', vines: 5, perVine: 8, shape: 'ovate', len: 0.08, wid: 0.05, colors: [PAT.spots('#2f6b2f', '#d9e0c8', 0.85)], flower: { color: '#f7e6ea', petals: 5, heads: 3, cluster: 10, size: 0.02, shape: 'lanceolate', centerColor: '#a8163a' } }],
];
const BY_CATEGORY = {
  succulente: { type: 'rosette', rings: 3, perRing: 6, shape: 'lanceolate', len: 0.2, wid: 0.06, colors: [PAT.solid('#6f9a6a')] },
  fleurie: { type: 'bush', shape: 'ovate', len: 0.07, wid: 0.04, count: 70, colors: [PAT.solid(G)], flower: { color: '#e45c8a', petals: 5, heads: 9, size: 0.06, shape: 'round' } },
  aromatique: { type: 'bush', shape: 'ovate', len: 0.06, wid: 0.035, count: 90, colors: [PAT.solid('#5a9a40')] },
  exterieur: { type: 'bush', shape: 'ovate', len: 0.07, wid: 0.04, count: 90, colors: [PAT.solid(G)] },
  interieur: { type: 'bigLeaf', leaves: 8, shape: 'ovate', len: 0.2, wid: 0.11, colors: [PAT.solid('#2f6b2f')] },
};

export function plantSpec(plant) {
  const n = norm(`${plant?.name} ${plant?.latin_name || ''}`);
  for (const [re, sp] of SPECS) if (re.test(n)) return sp;
  return BY_CATEGORY[plant?.category] || BY_CATEGORY.interieur;
}

const HEIGHT = { petit: 0.72, moyen: 1.0, grand: 1.32 };
const LS = 1.55; // taille des feuilles et fleurs

/**
 * Construit la plante en 3D.
 * ctx : { soilY, soilR, rimY, rimR, s } venant du pot.
 */
export function buildPlant(THREE, plant, pot) {
  const g = new THREE.Group();
  if (!plant) return g;
  let sp = plantSpec(plant);
  // couleur des fleurs de la variété (euphorbia rouge, hibiscus jaune…)
  if (plant.flower_color && sp.flower) {
    const fc = new THREE.Color(plant.flower_color);
    sp = { ...sp, flower: { ...sp.flower, color: plant.flower_color, colorBase: '#' + fc.clone().multiplyScalar(0.72).getHexString() } };
  }
  // port de la variété
  if (plant.habit === 'retombant' && sp.type !== 'trailing') {
    sp = { ...sp, type: 'trailing', vines: 7, perVine: 9, shape: ['needle', 'strap'].includes(sp.shape) ? 'ovate' : sp.shape, center: 14,
      flower: sp.flower ? { ...sp.flower, heads: 8, cluster: Math.min(5, sp.flower.cluster ?? 1) } : undefined };
  }
  if (plant.habit === 'grimpant') sp = { ...sp, type: 'climber', stake: /pothos|philodendron|monstera/i.test(plant.name) };
  const R = rng(hashStr(plant.name) ^ (plant.id || 0));
  const H = (HEIGHT[plant.size] ?? 0.7) * (sp.h ?? 1);
  const W = Math.max(pot.soilR * 1.45, H * 0.6);
  const M = mats(THREE);
  const ctx = { y0: pot.soilY, H, W, s: LS, M, soilR: pot.soilR, rimY: pot.rimY, rimR: pot.rimR };
  const scaled = { ...sp };
  if (sp.len != null) scaled.len = sp.len * LS;
  if (sp.wid != null) scaled.wid = sp.wid * LS;
  // longueurs > 0.3 = fraction de la hauteur de la plante (épées, grandes rosettes)
  if ((sp.type === 'sword' || sp.type === 'rosette') && sp.len > 0.3) scaled.len = H * Math.min(1.1, sp.len);
  if (sp.pat === 'sansevieria') {
    scaled.colors = [(T) => {
      const a = new T.Color('#26502e'), b = new T.Color('#6f9a72'), e = new T.Color('#d8c84a');
      return (x, t) => (Math.abs(x) > 0.82 ? e : Math.sin(t * 30 + x * 2) > 0.3 ? b : a);
    }];
  }
  const kind = { bush, stems, rosette, sword, cactus, tree, trailing, fronds, bigLeaf, herb, bamboo, orchid, caudex, climber }[sp.type] || bush;
  kind(THREE, g, R, ctx, scaled);
  if (sp.tufts) {
    // dracaena / yucca : touffes de feuilles en épée au bout des branches
    const tips = [];
    g.traverse((o) => { if (o.isMesh && o.geometry?.type === 'TubeGeometry') tips.push(o.geometry.parameters.path.getPointAt(1)); });
    const pl = [];
    tips.forEach((p) => { for (let i = 0; i < 16; i++) pl.push(leafMatrix(THREE, p, dirFrom(THREE, (i / 16) * Math.PI * 2, 0.3 + (i % 3) * 0.4), 0, 0.8 + R() * 0.3)); });
    leafSet(THREE, g, { shape: 'lanceolate', len: H * 0.32, wid: 0.03, bend: -0.25, fold: 0.3 }, sp.pat === 'yucca' ? sp.colors : [PAT.edge('#2f5a2a', '#9b2a3a', 0.8)], pl, M.glossy);
  }
  return g;
}
