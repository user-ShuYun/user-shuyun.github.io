const CACHE_NAME = 'kitsune-omikuji-v1';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './styles/style.css',
  './data/fortunes.js',
  './js/audio.js',
  './js/app.js',
  './assets/fox-mascot.png',
  './assets/omamori-charm.png',
  './assets/icon-192.png',
  './assets/icon-512.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(CORE_ASSETS);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.map(function (key) {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
          return null;
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) {
    return;
  }

  event.respondWith(
    caches.match(event.request).then(function (cached) {
      if (cached) {
        // 后台静默更新缓存
        fetch(event.request).then(function (resp) {
          if (resp && resp.status === 200) {
            caches.open(CACHE_NAME).then(function (cache) {
              cache.put(event.request, resp.clone());
            });
          }
        }).catch(function () {});
        return cached;
      }

      return fetch(event.request).then(function (resp) {
        if (!resp || resp.status !== 200) return resp;
        const copy = resp.clone();
        caches.open(CACHE_NAME).then(function (cache) {
          cache.put(event.request, copy);
        });
        return resp;
      });
    })
  );
});
