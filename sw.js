/* Point V1p service worker
 * App assets: cache-first. HTML and supported raster tiles: stale-while-revalidate.
 * Only previously fetched, retained tiles can work offline.
 * Bump APP_VERSION whenever deploying changed application assets.
 */
'use strict';

const APP_VERSION = 'v1p-1';
const APP_PREFIX = 'point-app-';
const APP_CACHE = APP_PREFIX + APP_VERSION;
// Keep field tiles across app-shell upgrades. Change only for a tile-schema change.
const TILE_CACHE = 'point-field-tiles-v1';
const MAX_TILES = 400;
const ROOT = new URL('./', self.location.href);
const localURL = path => new URL(path, ROOT).href;
const INDEX_URL = localURL('index.html');
const CORE = [INDEX_URL];
const OPTIONAL = [
  'manifest.webmanifest',
  'jszip.min.js',
  'WMPcompass.png',
  'fal_logo.png',
  'icons/icon-192.png',
  'mapLibre/maplibre-gl.mjs',
  'mapLibre/maplibre-gl.css'
].map(localURL);
const KNOWN_ASSETS = new Set(OPTIONAL);
let trimQueue = Promise.resolve();

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(APP_CACHE);
    // A missing application entry point fails installation.
    await cache.addAll(CORE.map(url => new Request(url, {cache: 'reload'})));
    // Missing optional files do not invalidate the entire installation.
    await Promise.all(OPTIONAL.map(async url => {
      try {
        await cache.add(new Request(url, {cache: 'reload'}));
      } catch (error) {
        console.warn('[Point SW] Asset not precached:', url, error);
      }
    }));
    // Deliberately no skipWaiting(): do not force an update during a survey.
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter(name => name.startsWith(APP_PREFIX) && name !== APP_CACHE)
      .map(name => caches.delete(name)));
    await trimTiles();
    await self.clients.claim();
  })());
});

// Explicit opt-in hook for a future app update UI. V1p does not send this message.
self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    event.waitUntil(self.skipWaiting());
  }
});

function isTile(url) {
  if (url.protocol !== 'https:') return false;
  const topoHost = /^(?:[abc]\.)?tile\.opentopomap\.org$/i.test(url.hostname);
  const topoPath = /^\/\d+\/\d+\/\d+\.png$/i.test(url.pathname);
  const esriHost = /^(?:server|services)\.arcgisonline\.com$/i.test(url.hostname);
  const esriPath = /^\/ArcGIS\/rest\/services\/World_Imagery\/MapServer\/tile\/\d+\/\d+\/\d+\/?$/i.test(url.pathname);
  return (topoHost && topoPath) || (esriHost && esriPath);
}

function tileKey(request) {
  const url = new URL(request.url);
  // OpenTopoMap a/b/c hosts serve equivalent coordinates. Deduplicate them.
  // Preserve query parameters so distinct provider variants are not conflated.
  if (/^[abc]\.tile\.opentopomap\.org$/i.test(url.hostname)) {
    url.hostname = 'a.tile.opentopomap.org';
  }
  return url.href;
}

function trimTiles() {
  // Serialize eviction passes to avoid competing removals during rapid panning.
  trimQueue = trimQueue.catch(() => {}).then(async () => {
    const cache = await caches.open(TILE_CACHE);
    const keys = await cache.keys();
    const excess = keys.length - MAX_TILES;
    for (let i = 0; i < excess; i++) await cache.delete(keys[i]);
  });
  return trimQueue;
}

async function saveResponse(cacheName, key, response, allowOpaque) {
  const acceptable = response && (
    (response.ok && response.status !== 206) ||
    (allowOpaque && response.type === 'opaque')
  );
  if (!acceptable) return;
  try {
    const cache = await caches.open(cacheName);
    await cache.put(key, response.clone());
    if (cacheName === TILE_CACHE) await trimTiles();
  } catch (error) {
    // Quota/cache failures must not discard a usable network response.
    console.warn('[Point SW] Cache write failed:', key, error);
  }
}

function staleWhileRevalidate(event, cacheName, key, allowOpaque = false) {
  const request = event.request;
  // Start and register the background work synchronously in the fetch handler.
  const update = (async () => {
    const response = await fetch(request);
    await saveResponse(cacheName, key, response, allowOpaque);
    return response;
  })();
  event.waitUntil(update.then(() => undefined, () => undefined));

  return (async () => {
    const cache = await caches.open(cacheName);
    const cached = await cache.match(key);
    if (cached) return cached;
    try {
      return await update;
    } catch (error) {
      if (request.mode === 'navigate') {
        const shell = await cache.match(INDEX_URL);
        if (shell) return shell;
        return new Response('Point is unavailable offline. Open the app online first.', {
          status: 503,
          headers: {'Content-Type': 'text/plain; charset=utf-8'}
        });
      }
      // Do not cache a fabricated blank tile or hide missing field coverage.
      return Response.error();
    }
  })();
}

async function cacheFirst(request) {
  const cache = await caches.open(APP_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    await saveResponse(APP_CACHE, request, response, false);
    return response;
  } catch (error) {
    return Response.error();
  }
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  const url = new URL(request.url);

  if (isTile(url)) {
    event.respondWith(staleWhileRevalidate(event, TILE_CACHE, tileKey(request), true));
    return;
  }

  // Do not intercept NOAA calculations or unrelated third-party requests.
  if (url.origin !== ROOT.origin || !url.pathname.startsWith(ROOT.pathname)) return;

  const isAppEntry = url.pathname === ROOT.pathname ||
    url.pathname === new URL(INDEX_URL).pathname;
  if (request.mode === 'navigate' && isAppEntry) {
    // Preserve demo and other query-string semantics as distinct HTML cache keys.
    event.respondWith(staleWhileRevalidate(event, APP_CACHE, request));
    return;
  }

  const isAsset = KNOWN_ASSETS.has(url.href) ||
    ['script', 'style', 'image', 'font', 'worker', 'manifest'].includes(request.destination);
  if (isAsset) event.respondWith(cacheFirst(request));
});
