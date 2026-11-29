// Mission: Future v2 - Service Worker (Offline Cache)
const CACHE_NAME = 'mission-future-v2-cache-3';
const ASSETS = [
  './',
  './index.html',
  './teacher.html',
  './icon.svg',
  './manifest.webmanifest',
  './css/style.css',
  './js/audio.js',
  './js/telemetry.js',
  './js/game.js',
  './js/teacher.js'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS);
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((k) => {
          if (k !== CACHE_NAME) return caches.delete(k);
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  // Offline-first strategy: Cache first, fallback to network
  e.respondWith(
    caches.match(e.request).then((res) => {
      if (res) return res;
      return fetch(e.request).then((networkRes) => {
        // Dynamically cache other internal assets if same-origin and OK
        if (networkRes && networkRes.ok && e.request.url.startsWith(self.location.origin) && e.request.method === 'GET') {
          caches.open(CACHE_NAME).then((cache) => cache.put(e.request, networkRes.clone()));
        }
        return networkRes;
      }).catch(() => {
        // Return cached index.html for navigation requests if offline
        if (e.request.mode === 'navigate') {
          return caches.match('./index.html');
        }
      });
    })
  );
});
