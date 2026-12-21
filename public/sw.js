// Service worker FIORA : permet d'installer l'app sur le téléphone
// et garde une copie de l'interface + du dictionnaire pour un usage hors ligne.
const CACHE = 'fiora-v3';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['/', '/manifest.webmanifest'])));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // Parmi l'API, seules les données publiques sont gardées (jamais le compte, les commandes ou l'admin).
  if (url.pathname.startsWith('/api/') && !/^\/api\/(catalog|dictionary|reviews|business-info)(\/|$)/.test(url.pathname)) return;

  // Réseau d'abord, cache en secours (hors ligne).
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(e.request).then((r) => r || (e.request.mode === 'navigate' ? caches.match('/') : undefined))
      )
  );
});
