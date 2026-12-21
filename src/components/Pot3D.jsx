import { useEffect, useRef, useState } from 'react';
import { CompositionImage } from './PotPreview.jsx';
import { buildPlant } from './plants3d.js';
import { buildPot, addLights } from './scene3d.js';

// =====================================================================
// Composition en 3D (three.js) : pot en volume avec lumière et reflets,
// terre + cailloux blancs, et la vraie photo de la plante.
// Glisser pour tourner autour. Si la 3D n'est pas possible → dessin 2D.
// =====================================================================

const PLANT_SIZE = { petit: 1.05, moyen: 1.35, grand: 1.7 };

export default function Pot3D({ plant, pot, height = 380, onPotClick, onPlantClick }) {
  const mount = useRef(null);
  const ctx = useRef(null);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [potKey, setPotKey] = useState(0);
  const clicks = useRef({ onPotClick, onPlantClick });
  clicks.current = { onPotClick, onPlantClick };

  // Création de la scène (une seule fois)
  useEffect(() => {
    let disposed = false;
    let cleanup = () => {};
    (async () => {
      try {
        const THREE = await import('three');
        const { OrbitControls } = await import('three/examples/jsm/controls/OrbitControls.js');
        const { RoomEnvironment } = await import('three/examples/jsm/environments/RoomEnvironment.js');
        if (disposed || !mount.current) return;
        const el = mount.current;
        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: false });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.05;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        el.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        const pmrem = new THREE.PMREMGenerator(renderer);
        scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        scene.environmentIntensity = 0.55;

        const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableZoom = false;
        controls.enablePan = false;
        controls.enableDamping = true;
        controls.minPolarAngle = 0.95;
        controls.maxPolarAngle = 1.5;
        controls.autoRotate = true;
        controls.autoRotateSpeed = 1.6;
        let resume;
        controls.addEventListener('start', () => { controls.autoRotate = false; clearTimeout(resume); });
        controls.addEventListener('end', () => { resume = setTimeout(() => (controls.autoRotate = true), 4000); });

        addLights(THREE, scene);

        const potGroup = new THREE.Group();
        scene.add(potGroup);
        const plantGroup = new THREE.Group();
        scene.add(plantGroup);

        const resize = () => {
          const w = el.clientWidth || 300;
          renderer.setSize(w, height, false);
          camera.aspect = w / height;
          camera.updateProjectionMatrix();
        };
        resize();
        const ro = new ResizeObserver(resize);
        ro.observe(el);

        // Clic sur le pot / la plante (sans glisser)
        const ray = new THREE.Raycaster();
        let down = null;
        const onDown = (e) => (down = { x: e.clientX, y: e.clientY });
        const onUp = (e) => {
          if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return;
          const r = renderer.domElement.getBoundingClientRect();
          ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
          const hit = ray.intersectObjects([...plantGroup.children, ...potGroup.children], true)[0];
          if (!hit) return;
          let o = hit.object;
          while (o && o !== plantGroup && o !== potGroup) o = o.parent;
          if (o === plantGroup) clicks.current.onPlantClick?.();
          else clicks.current.onPotClick?.();
        };
        renderer.domElement.addEventListener('pointerdown', onDown);
        renderer.domElement.addEventListener('pointerup', onUp);

        let raf;
        let visible = true;
        const io = new IntersectionObserver(([en]) => (visible = en.isIntersecting));
        io.observe(el);
        const loop = () => {
          raf = requestAnimationFrame(loop);
          if (!visible) return;
          controls.update();
          renderer.render(scene, camera);
        };
        loop();

        ctx.current = { THREE, scene, camera, controls, potGroup, plantGroup, renderer };
        setReady(true);
        cleanup = () => {
          cancelAnimationFrame(raf);
          clearTimeout(resume);
          ro.disconnect();
          io.disconnect();
          controls.dispose();
          renderer.domElement.removeEventListener('pointerdown', onDown);
          renderer.domElement.removeEventListener('pointerup', onUp);
          scene.traverse((o) => {
            o.geometry?.dispose();
            if (o.material) [].concat(o.material).forEach((m) => { m.map?.dispose(); m.dispose(); });
          });
          pmrem.dispose();
          renderer.dispose();
          renderer.domElement.remove();
          ctx.current = null;
        };
      } catch (e) {
        console.warn('3D indisponible, affichage 2D :', e);
        if (!disposed) setFailed(true);
      }
    })();
    return () => {
      disposed = true;
      cleanup();
    };
  }, [height]);

  // Pot : reconstruit quand le pot change
  useEffect(() => {
    const c = ctx.current;
    if (!c || !ready) return;
    const { THREE, potGroup } = c;
    potGroup.children.forEach((o) => { o.geometry.dispose(); [].concat(o.material).forEach((m) => { m.map?.dispose(); m.dispose(); }); });
    potGroup.clear();
    const { prof } = buildPot(THREE, pot, potGroup);
    c.prof = prof;
    setPotKey((k) => k + 1);
  }, [ready, pot?.id, pot?.color, pot?.accent, pot?.pattern, pot?.size, pot?.category, pot?.shape]);

  // Plante en 3D : reconstruite quand la plante ou le pot change
  useEffect(() => {
    const c = ctx.current;
    if (!c || !ready || !c.prof) return;
    const { THREE, plantGroup, camera, controls } = c;
    const disposeAll = (o) => o.traverse((m) => { m.geometry?.dispose(); if (m.material) [].concat(m.material).forEach((x) => x.dispose()); });
    plantGroup.children.forEach(disposeAll);
    plantGroup.clear();
    let top = c.prof.H;
    try {
      const p = buildPlant(THREE, plant, c.prof);
      plantGroup.add(p);
      const box = new THREE.Box3().setFromObject(p);
      if (!box.isEmpty() && Number.isFinite(box.max.y)) top = Math.max(top, Math.min(box.max.y, 4));
    } catch (e) {
      console.warn('Plante 3D :', e);
    }
    // cadrage de la caméra sur la composition
    controls.target.set(0, top / 2, 0);
    const dist = Math.max(4.2, top * 2.5 + 1.3);
    const dir = camera.position.clone().sub(controls.target);
    if (dir.length() < 0.1) dir.set(0, 0.35, 1);
    dir.setLength(dist);
    camera.position.copy(controls.target).add(dir);
    controls.update();
  }, [ready, potKey, plant?.id]);

  if (failed) return <CompositionImage plant={plant} pot={pot} height={height - 40} />;
  return (
    <div className="pot3d" ref={mount} style={{ height }}>
      {!ready && <div className="pot3d-loading">🪴</div>}
    </div>
  );
}
