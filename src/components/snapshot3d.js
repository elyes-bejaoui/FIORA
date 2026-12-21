// Vignettes 3D : une seule scène cachée dessine chaque composition (pot + vraie
// plante 3D, avec sa variété) en image, une fois. Les cartes (cadeaux, coups de
// cœur, accueil, panier) affichent ensuite cette image : pas de dizaines de 3D
// qui tournent en même temps.
import { buildPot, addLights } from './scene3d.js';
import { buildPlant } from './plants3d.js';

const cache = new Map(); // clé -> dataURL (ou null si échec)
const waiting = new Map(); // clé -> Promise
let engine = null; // Promise<{ THREE, renderer, scene, camera, potGroup, plantGroup }>
let queue = Promise.resolve();

const keyOf = (plant, pot, w, h) =>
  [plant?.id, plant?.name, plant?.flower_color, plant?.habit, pot?.id, pot?.color, pot?.accent, pot?.pattern, pot?.size, pot?.shape, pot?.category, w, h].join('|');

function getEngine() {
  if (!engine) {
    engine = (async () => {
      const THREE = await import('three');
      const { RoomEnvironment } = await import('three/examples/jsm/environments/RoomEnvironment.js');
      const canvas = document.createElement('canvas');
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
      renderer.setPixelRatio(1);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      const scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environmentIntensity = 0.55;
      addLights(THREE, scene, 512);
      const potGroup = new THREE.Group();
      const plantGroup = new THREE.Group();
      scene.add(potGroup, plantGroup);
      const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
      return { THREE, renderer, scene, camera, potGroup, plantGroup };
    })();
    engine.catch(() => {});
  }
  return engine;
}

function clearGroup(g) {
  g.traverse((o) => {
    o.geometry?.dispose();
    if (o.material) [].concat(o.material).forEach((m) => { m.map?.dispose(); m.dispose(); });
  });
  g.clear();
}

async function draw(plant, pot, w, h) {
  const { THREE, renderer, scene, camera, potGroup, plantGroup } = await getEngine();
  clearGroup(potGroup);
  clearGroup(plantGroup);
  const { prof } = buildPot(THREE, pot, potGroup);
  let top = prof.H;
  let half = prof.rimR;
  if (plant) {
    try {
      const p = buildPlant(THREE, plant, prof);
      plantGroup.add(p);
      const box = new THREE.Box3().setFromObject(p);
      if (!box.isEmpty() && Number.isFinite(box.max.y)) {
        top = Math.max(top, Math.min(box.max.y, 4));
        half = Math.max(half, Math.min(Math.max(-box.min.x, box.max.x, -box.min.z, box.max.z), 2.5));
      }
    } catch (e) {
      console.warn('Plante 3D :', e);
    }
  }
  // cadrage : toute la composition, légèrement vue d'au-dessus
  const scale = 2; // rendu en 2× pour les écrans nets
  renderer.setSize(w * scale, h * scale, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  const vFov = (camera.fov * Math.PI) / 180;
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
  const needV = (top * 1.12) / 2 / Math.tan(vFov / 2);
  const needH = (half * 1.15) / Math.tan(hFov / 2);
  const dist = Math.max(needV, needH) + half;
  const target = new THREE.Vector3(0, top / 2, 0);
  const dir = new THREE.Vector3(0.28, 0.32, 1).normalize().multiplyScalar(dist);
  camera.position.copy(target).add(dir);
  camera.lookAt(target);
  renderer.render(scene, camera);
  return renderer.domElement.toDataURL('image/png');
}

/** Image (dataURL) de la composition en 3D. Résout null si la 3D est impossible. */
export function snapshot(plant, pot, w, h) {
  w = Math.round(w);
  h = Math.round(h);
  const k = keyOf(plant, pot, w, h);
  if (cache.has(k)) return Promise.resolve(cache.get(k));
  if (waiting.has(k)) return waiting.get(k);
  const job = (queue = queue.then(
    () =>
      // laisse le navigateur respirer entre deux vignettes
      new Promise((res) => (window.requestIdleCallback || setTimeout)(() => res(), { timeout: 200 }))
        .then(() => draw(plant, pot, w, h))
        .catch((e) => {
          console.warn('Vignette 3D indisponible :', e);
          return null;
        })
        .then((url) => {
          cache.set(k, url);
          waiting.delete(k);
          return url;
        }),
  ));
  waiting.set(k, job);
  return job;
}

export const cachedSnapshot = (plant, pot, w, h) => cache.get(keyOf(plant, pot, Math.round(w), Math.round(h)));
