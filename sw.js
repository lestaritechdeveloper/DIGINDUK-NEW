/* ========================================================
   DIGINDUK — SERVICE WORKER (PWA Shell Cache)
   Strategi: Network-First untuk aset aplikasi, bypass untuk API/Firebase.
   ======================================================== */

const CACHE_NAME = 'diginduk-pwa-v3';
const APP_SHELL = [
  './',
  './index.html',
  './favicon.svg',
  './manifest.webmanifest',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/icon-maskable-512.png',
  './css/main.css',
  './css/variables.css',
  './css/base.css',
  './css/layout.css',
  './css/components.css',
  './css/modals.css',
  './css/pages/login.css',
  './css/pages/dashboard.css',
  './css/pages/mobilitas.css',
  './css/pages/laporan.css',
  './js/main.js',
  './js/config/firebase.js',
  './js/state/store.js',
  './js/utils/dom.js',
  './js/utils/formatters.js',
  './js/utils/validation.js',
  './js/components/charts.js',
  './js/components/fab.js',
  './js/components/navigation.js',
  './js/components/pagination.js',
  './js/services/auth.service.js',
  './js/services/backup.service.js',
  './js/services/firebase.service.js',
  './js/services/laporan.service.js',
  './js/pages/dashboard.page.js',
  './js/pages/kelahiran.page.js',
  './js/pages/kematian.page.js',
  './js/pages/kk.page.js',
  './js/pages/mobilitas.page.js',
  './js/pages/penduduk.page.js',
  './js/pages/sementara.page.js',
  './js/pages/users.page.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Hanya cache request same-origin; biarkan Firebase/CDN/API langsung ke jaringan
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then((cached) => cached || (req.mode === 'navigate' ? caches.match('./index.html') : undefined)))
  );
});
