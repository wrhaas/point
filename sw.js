/* Point V1e PWA Service Worker
 * Caches the app shell for offline field use.
 * Scope is determined by registration path: navigator.serviceWorker.register('./sw.js')
 */

const CACHE_PREFIX = "point-v1e-pwa-cache-";
const CACHE_NAME = `${CACHE_PREFIX}v1`;

const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./sw.js",
  "./jszip.min.js",
  "./WMPcompass.png",
  "./fal_logo.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/maskable-512.png"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys =>
        Promise.all(
          keys
            .filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
            .map(key => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;

  const requestUrl = new URL(event.request.url);

  // Avoid caching non-HTTP(S) schemes.
  if (requestUrl.protocol !== "http:" && requestUrl.protocol !== "https:") return;

  // Network-first for NOAA declination calls so live declination can update when online.
  if (requestUrl.hostname.includes("ngdc.noaa.gov") || requestUrl.hostname.includes("noaa.gov")) {
    event.respondWith(
      fetch(event.request)
        .catch(() => caches.match(event.request))
    );
    return;
  }

  // Navigation fallback: serve cached app shell when offline.
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request)
        .then(response => {
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, responseClone));
          return response;
        })
        .catch(() => caches.match("./index.html"))
    );
    return;
  }

  // Cache-first for same-origin static assets, with runtime update when available.
  if (requestUrl.origin === self.location.origin) {
    event.respondWith(
      caches.match(event.request)
        .then(cachedResponse => {
          if (cachedResponse) {
            fetch(event.request)
              .then(networkResponse => {
                if (networkResponse && networkResponse.ok) {
                  caches.open(CACHE_NAME).then(cache => cache.put(event.request, networkResponse.clone()));
                }
              })
              .catch(() => {});
            return cachedResponse;
          }

          return fetch(event.request)
            .then(networkResponse => {
              if (networkResponse && networkResponse.ok) {
                const responseClone = networkResponse.clone();
                caches.open(CACHE_NAME).then(cache => cache.put(event.request, responseClone));
              }
              return networkResponse;
            })
            .catch(() => {
              if (event.request.destination === "image") {
                return caches.match("./WMPcompass.png");
              }
              return new Response("Offline and asset not cached.", {
                status: 503,
                statusText: "Service Unavailable",
                headers: { "Content-Type": "text/plain; charset=utf-8" }
              });
            });
        })
    );
    return;
  }

  // For third-party requests, try network then cache if available.
  event.respondWith(
    fetch(event.request)
      .then(response => {
        if (response && response.ok) {
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, responseClone));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
