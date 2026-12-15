const CACHE_NAME = 'salary-tracker-v269';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/base.css?v=20261215f',
  './css/components.css?v=20261215f',
  './css/modals.css?v=20261215f',
  './js/app.js?v=20261215f',
  './assets/backgrounds/bg-liquid-light.svg?v=20261111r',
  './assets/backgrounds/bg-liquid-dark.svg?v=20261111r',
  './js/config.js',
  './js/i18n.js',
  './js/theme.js',
  './js/state.js',
  './js/calculator.js',
  './js/services/supabase.js',
  './js/ui/toast.js',
  './js/ui/dialog.js',
  './js/ui/haptic.js',
  './js/ui/select.js',
  './js/ui/chart.js',
  './js/ui/canvas-slip.js',
  './js/ui/export.js',
  './js/ui/modals.js',
  './js/ui/avatars.js',
  './js/vendor/morphicons/element.js',
  './js/vendor/morphicons/index.js',
  './js/vendor/morphicons/adapters.js',
  './js/vendor/morphicons/controller--7SSBggk.js',
  './js/vendor/morphicons/dom.js',
  './js/vendor/morphicons/normalize-CYnN3Npw.js',
  './js/vendor/morphicons/region.js',
  './js/vendor/morphicons/region-BjECuWZR.js',
  './js/vendor/morphicons/resample-CXlaZ5ZQ.js',
  './js/vendor/morphicons/spring-B_P92nf6.js',
  './assets/avatars/vibrent_1.png',
  './assets/avatars/vibrent_2.png',
  './assets/avatars/vibrent_3.png',
  './assets/avatars/vibrent_4.png',
  './assets/avatars/vibrent_5.png',
  './assets/avatars/vibrent_6.png',
  './assets/icons/apple-touch-icon.png',
  './assets/icons/icon-192.png',
  './assets/icons/icon.svg'
];

const OPTIONAL_ASSETS = [
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await cache.addAll(CORE_ASSETS);
      try {
        await cache.addAll(OPTIONAL_ASSETS);
      } catch (err) {
        console.warn('Optional asset caching skipped:', err);
      }
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = event.request.url;
  if (url.includes('.supabase.co')) {
    return;
  }

  event.respondWith(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.match(event.request).then((cachedResponse) => {
        const fetchPromise = fetch(event.request)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              cache.put(event.request, networkResponse.clone());
            }
            return networkResponse;
          })
          .catch(() => cachedResponse);

        return cachedResponse || fetchPromise;
      });
    })
  );
});
