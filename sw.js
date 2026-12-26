/* Point V1w service worker — cache-first / stale-while-revalidate.
 * Tiles are cached only when requested: no bulk downloading or prefetching.
 * Cached maps remain usable while offline, subject to browser storage eviction.
 * Deploy next to index.html over HTTPS (or localhost).
 */
'use strict';
const APP_CACHE = 'point-app-v1w-tiles-r2';
// Stable provider caches survive app-shell version updates.
const TOPO_CACHE = 'point-tiles-opentopo-v1';
const ESRI_CACHE = 'point-tiles-esri-v1';
const LIMIT = 1200;
const ROOT = self.registration.scope;
const local = path => new URL(path, ROOT).href;
const SHELL = [
  'index.html', 'manifest.webmanifest', 'jszip.min.js',
  'WMPcompass.png', 'fal_logo.png',
  'mapLibre/maplibre-gl.mjs', 'mapLibre/maplibre-gl.css',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png'
].map(local);
const SHELL_SET = new Set(SHELL);

self.addEventListener('install', event => {
  // Fail installation if the offline shell is incomplete; retain the old worker.
  event.waitUntil(caches.open(APP_CACHE).then(cache => cache.addAll(SHELL)));
  // No skipWaiting: do not replace the worker during a running survey.
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('point-app-') && key !== APP_CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

function tileTarget(url) {
  if (url.protocol !== 'https:') return null;
  let m;
  if (/^(?:[abc]\.)?tile\.opentopomap\.org$/.test(url.hostname) &&
      (m = url.pathname.match(/^\/(\d+)\/(\d+)\/(\d+)\.png$/))) {
    // All OpenTopoMap subdomains address the same z/x/y tile.
    return { cache: TOPO_CACHE,
      key: 'https://a.tile.opentopomap.org/' + m.slice(1).join('/') + '.png' + url.search };
  }
  if (['server.arcgisonline.com', 'services.arcgisonline.com'].includes(url.hostname) &&
      (m = url.pathname.match(/^\/ArcGIS\/rest\/services\/World_Imagery\/MapServer\/tile\/(\d+)\/(\d+)\/(\d+)\/?$/i))) {
    // Esri uses z/y/x order. Normalize the two equivalent hosts.
    return { cache: ESRI_CACHE,
      key: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/' + m.slice(1).join('/') + url.search };
  }
  return null;
}

// Serialize writes/evictions per provider to prevent concurrent trim races.
const queues = new Map();
function saveTile(target, response) {
  const next = (queues.get(target.cache) || Promise.resolve()).then(async () => {
    const cache = await caches.open(target.cache);
    await cache.put(target.key, response);
    const keys = await cache.keys();
    for (let i = 0; i < keys.length - LIMIT; i++) await cache.delete(keys[i]);
  }).catch(error => console.warn('Point tile cache write failed:', error));
  queues.set(target.cache, next);
  return next;
}

function tileFetch(event, target) {
  // Begin the cache lookup and network refresh concurrently. A cache hit is
  // returned immediately, without waiting for the network or a cache write.
  const cached = caches.open(target.cache).then(c => c.match(target.key)).catch(() => undefined);
  const network = fetch(event.request).catch(() => null);
  const saved = network.then(async response => {
    // Opaque no-CORS images have status 0; Cache.put supports these responses.
    if (response && (response.ok || response.type === 'opaque')) {
      await saveTile(target, response.clone());
    }
  });
  // Keep background refresh AND writes alive after returning a cached response.
  event.waitUntil(saved);
  event.respondWith((async () => {
    const hit = await cached;
    if (hit) return hit;
    const response = await network;
    return response || Response.error();
  })());
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  const url = new URL(request.url);
  const target = tileTarget(url);
  if (target) { tileFetch(event, target); return; }

  // Do not intercept unrelated cross-origin APIs or arbitrary local resources.
  const key = request.mode === 'navigate' &&
    (url.pathname === new URL(ROOT).pathname || url.pathname === new URL(local('index.html')).pathname)
      ? local('index.html') : url.href;
  if (!SHELL_SET.has(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(APP_CACHE);
    const hit = await cache.match(key);
    return hit || fetch(request);
  })());
});
