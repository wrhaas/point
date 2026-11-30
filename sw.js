/* Point V1l Service Worker
 * Offline app-shell cache for the Point PWA.
 *
 * Required local files expected beside index.html:
 * - index.html
 * - manifest.webmanifest
 * - jszip.min.js  (official JSZip build for .point ZIP import/export)
 * - WMPcompass.png
 * - fal_logo.png
 * - icons/icon-192.png
 * - icons/icon-512.png
 * - icons/maskable-512.png
 */

const CACHE_NAME = "point-v1l-app-shell-v1";

const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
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
      .then(keys => Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;

  // Only handle GET requests. Let POST/PUT/etc. pass through untouched.
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Keep the service worker scoped to same-origin app assets.
  if (url.origin !== self.location.origin) return;

  // Navigation requests: network-first so deployed updates are picked up,
  // cache fallback so the installed PWA still opens offline.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(response => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => {
            cache.put("./index.html", copy);
            cache.put("./", response.clone());
          });
          return response;
        })
        .catch(() => caches.match("./index.html").then(cached => cached || caches.match("./")))
    );
    return;
  }

  // App shell/static assets: cache-first for reliable offline behavior,
  // with background cache refresh when online.
  event.respondWith(
    caches.match(request).then(cached => {
      const networkFetch = fetch(request)
        .then(response => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);

      return cached || networkFetch;
    })
  );
});
