/* Point V1l PWA Service Worker
 * App: Point: Open archaeology siteless survey App
 * Lab: Forager Archaeology Lab
 * Purpose: Offline app-shell caching for index.html, manifest, local JSZip dependency,
 * branding images, and PWA icons.
 */

const POINT_VERSION = "V1l";
const CACHE_NAME = "point-v1l-app-shell";
const RUNTIME_CACHE = "point-v1l-runtime";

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
    caches.keys().then(keys => {
      return Promise.all(
        keys
          .filter(key => key !== CACHE_NAME && key !== RUNTIME_CACHE)
          .map(key => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

async function networkFirst(request) {
  try {
    const fresh = await fetch(request);
    const cache = await caches.open(RUNTIME_CACHE);
    cache.put(request, fresh.clone());
    return fresh;
  } catch (err) {
    const cached = await caches.match(request);
    if (cached) return cached;
    return caches.match("./index.html");
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  if (response && response.ok) {
    const cache = await caches.open(RUNTIME_CACHE);
    cache.put(request, response.clone());
  }
  return response;
}

self.addEventListener("fetch", event => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Only handle same-origin app assets. This avoids interfering with external links.
  if (url.origin !== self.location.origin) return;

  // Navigation requests should prefer the network, then fall back to cached index.html.
  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request));
    return;
  }

  // App shell and static assets should load cache-first for offline reliability.
  if (
    url.pathname.endsWith("/") ||
    url.pathname.endsWith("/index.html") ||
    url.pathname.endsWith("/manifest.webmanifest") ||
    url.pathname.endsWith("/jszip.min.js") ||
    url.pathname.endsWith("/WMPcompass.png") ||
    url.pathname.endsWith("/fal_logo.png") ||
    url.pathname.includes("/icons/") ||
    url.pathname.endsWith(".png") ||
    url.pathname.endsWith(".webp") ||
    url.pathname.endsWith(".jpg") ||
    url.pathname.endsWith(".jpeg") ||
    url.pathname.endsWith(".svg") ||
    url.pathname.endsWith(".css") ||
    url.pathname.endsWith(".js")
  ) {
    event.respondWith(cacheFirst(request));
  }
});
