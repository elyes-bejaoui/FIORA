// Scène 3D partagée : le Composer (Pot3D) et les vignettes (snapshot3d)
// dessinent exactement le même pot, la même terre et la même plante.
import { potOutline, paintPot } from './potShapes.js';

export const SCALE = { petit: 0.78, moyen: 0.92, grand: 1.06 };

/** Texture du pot : couleur + décor peint. */
export function potTexture(THREE, pot) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  paintPot(c.getContext('2d'), 1024, 512, pot);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

/** Profil du pot (selon sa forme) tourné à 360° = pot en volume. */
export function potProfile(THREE, s, shape) {
  const o = potOutline(shape);
  const H = o.h * s;
  const pts = [new THREE.Vector2(0, 0)];
  for (const [r, y] of o.pts) pts.push(new THREE.Vector2(r * s, y * H));
  const top = o.pts[o.pts.length - 1][0] * s;
  const inner = o.inner * s;
  const soilY = H - Math.min(0.055 * s, H * 0.08);
  pts.push(new THREE.Vector2(inner, H - 0.01 * s), new THREE.Vector2(inner - 0.01 * s, soilY - 0.02 * s), new THREE.Vector2(0, soilY - 0.02 * s));
  return { pts, H, rt: top, s, soilY, soilR: inner - 0.02 * s, rimY: H, rimR: top, handles: o.handles };
}


/** Pot complet (corps, anses, terre, cailloux) dans un groupe. Retourne aussi son profil. */
export function buildPot(THREE, pot, potGroup = new THREE.Group()) {
  const s = SCALE[pot?.size] ?? 0.92;
  const prof = potProfile(THREE, s, pot?.shape);
  const glazed = pot?.category && pot.category !== 'naturel';
  const map = potTexture(THREE, pot);
  map.repeat.set(1, 1);
  const mat = glazed
    ? new THREE.MeshPhysicalMaterial({ map, roughness: 0.28, clearcoat: 0.9, clearcoatRoughness: 0.15, side: THREE.DoubleSide })
    : new THREE.MeshStandardMaterial({ map, roughness: 0.93, metalness: 0, side: THREE.DoubleSide });
  const lathe = new THREE.LatheGeometry(prof.pts, 96);
  // texture répartie selon la hauteur (le décor suit la forme du pot)
  const pa = lathe.attributes.position;
  const uv = lathe.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, Math.min(1, Math.max(0, pa.getY(i) / prof.H)));
  const body = new THREE.Mesh(lathe, mat);
  body.castShadow = true;
  body.receiveShadow = true;
  potGroup.add(body);
  if (prof.handles) {
    for (const side of [-1, 1]) {
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.11 * s, 0.03 * s, 12, 24, Math.PI), mat);
    h.rotation.z = -side * Math.PI / 2;
    h.position.set(side * 0.52 * s, prof.H * 0.72, 0);
    h.castShadow = true;
    potGroup.add(h);
    }
  }

  // Terre
  const soil = new THREE.Mesh(
    new THREE.CylinderGeometry(prof.soilR, prof.soilR, 0.02, 64),
    new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 1 }),
  );
  soil.position.y = prof.soilY;
  soil.receiveShadow = true;
  potGroup.add(soil);

  // Cailloux décoratifs (pierres des mers)
  const pebbleGeo = new THREE.SphereGeometry(1, 10, 8);
  const tones = [0xf2ede3, 0xd9d1c2, 0xfaf7f0, 0xbfb6a6];
  for (let i = 0; i < 70; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * (prof.soilR - 0.04 * s);
    const sz = (0.022 + Math.random() * 0.02) * s;
    const m = new THREE.Mesh(pebbleGeo, new THREE.MeshStandardMaterial({ color: tones[i % 4], roughness: 0.55 }));
    m.scale.set(sz * 1.3, sz * 0.6, sz);
    m.rotation.y = Math.random() * Math.PI;
    m.position.set(Math.cos(a) * r, prof.soilY + 0.012, Math.sin(a) * r);
    potGroup.add(m);
  }
  return { group: potGroup, prof };
}

/** Lumières communes. */
export function addLights(THREE, scene, shadowSize = 1024) {
  const key = new THREE.DirectionalLight(0xfff3e0, 2.2);
  key.position.set(2.5, 4, 3);
  key.castShadow = true;
  key.shadow.mapSize.set(shadowSize, shadowSize);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 12;
  key.shadow.radius = 6;
  scene.add(key, new THREE.HemisphereLight(0xffffff, 0xd9c8a8, 0.8));
  const rim = new THREE.DirectionalLight(0xdfeaff, 0.8);
  rim.position.set(-3, 2, -2.5);
  scene.add(rim);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.ShadowMaterial({ opacity: 0.2 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
}
