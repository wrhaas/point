/* Point V1g PWA Service Worker
 * Provides app-shell caching, offline startup, same-origin runtime caching,
 * and cache cleanup for the V1g release.
 *
 * Note: A service worker can improve offline loading and asset caching, but it
 * cannot guarantee background GNSS tracking when the browser, operating system,
 * or device power policy suspends the PWA.
 */

const CACHE_NAME = "point-v1g-pwa-cache-v1";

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
      .catch(error => {
        console.warn("Point V1g app-shell caching failed:", error);
      })
  );

  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys
        .filter(key => key !== CACHE_NAME && key.startsWith("point-"))
        .map(key => caches.delete(key))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Restrict handling to same-origin requests so third-party services,
  // browser-extension URLs, and external CDN calls are not intercepted.
  if (url.origin !== self.location.origin) return;

  // Navigation requests: use network-first so updated index.html files load
  // when online; fall back to cached index.html when offline.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(response => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put("./index.html", copy));
          return response;
        })
        .catch(() => caches.match("./index.html"))
    );
    return;
  }

  // App shell/static assets: use cache-first for fast offline behavior,
  // then populate cache from successful same-origin network responses.
  event.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;

      return fetch(request).then(response => {
        if (!response || response.status !== 200 || response.type !== "basic") {
          return response;
        }

        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
        return response;
      });
    })
  );
});
