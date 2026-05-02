// GlobeGame — Service Worker (offline cache)
const CACHE_NAME = 'globegame-v3';
const URLS_TO_CACHE = [
  '/',
  '/index.html',
  '/css/styles.css',
  '/js/utils.js',
  '/js/input.js',
  '/js/audio.js',
  '/js/particles.js',
  '/js/background.js',
  '/js/player.js',
  '/js/obstacles.js',
  '/js/powerups.js',
  '/js/waves.js',
  '/js/bosses.js',
  '/js/shop.js',
  '/js/achievements.js',
  '/js/floatingtext.js',
  '/js/leveling.js',
  '/js/dailies.js',
  '/js/stats.js',
  '/js/ui.js',
  '/js/main.js',
  '/manifest.json',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(URLS_TO_CACHE)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  e.respondWith(
    caches.match(e.request).then(cached => cached || fetch(e.request))
  );
});
