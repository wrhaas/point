/* Point V1f Service Worker
 * Offline app-shell caching for GitHub Pages or any HTTPS host.
 * Scope is controlled by registration path: navigator.serviceWorker.register('./sw.js')
 */

const CACHE_NAME = "point-v1f-pwa-cache-v1";
const CACHE_PREFIX = "point-v1f-pwa-cache-";

const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./jszip.min.js",
  "./WMPcompass.png",
  "./pointLogo.png",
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
          .filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;

  const requestUrl = new URL(event.request.url);

  // Only handle same-origin requests. This prevents accidental caching of unrelated third-party resources.
  if (requestUrl.origin !== self.location.origin) return;

  // For page navigation, use network-first so updates are discovered, with offline fallback.
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request)
        .then(response => {
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put("./index.html", responseClone));
          return response;
        })
        .catch(() => caches.match("./index.html"))
    );
    return;
  }

  // For app assets, use cache-first with background runtime caching.
  event.respondWith(
    caches.match(event.request)
      .then(cachedResponse => {
        if (cachedResponse) return cachedResponse;

        return fetch(event.request)
          .then(networkResponse => {
            if (!networkResponse || networkResponse.status !== 200) {
              return networkResponse;
            }

            const responseClone = networkResponse.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(event.request, responseClone));
            return networkResponse;
          });
      })
      .catch(() => {
        if (event.request.destination === "image") {
          return caches.match("./WMPcompass.png");
        }

        return new Response("Point V1f is offline and this resource is not cached.", {
          status: 503,
          statusText: "Service Unavailable",
          headers: { "Content-Type": "text/plain; charset=utf-8" }
        });
      })
  );
});
