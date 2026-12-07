/* ==========================================================================
   Point V1s service worker
   Place this file in the same folder as index.html (the worker scope).

   Strategies
   - OpenTopoMap + Esri World Imagery tiles:
       Cache-first. A cached tile is served immediately. If it is older than
       TILE_FRESH_MS (or has no timestamp), it is refreshed in the background
       (stale-while-revalidate). Uncached tiles are fetched, then stored.
   - index.html and manifest.webmanifest: stale-while-revalidate.
   - Other same-origin GET files (jszip, MapLibre, images, icons): cache-first.
   - Everything else (e.g. NOAA declination lookup): not intercepted.

   Tile caches are NOT versioned with APP_VERSION, so saved field maps survive
   app updates. Names match the previously deployed worker.
   ========================================================================== */
'use strict';

const APP_VERSION = 'v1s';
const APP_CACHE = `point-app-${APP_VERSION}`;

const TILE_CACHES = {
  opentopo: 'point-tiles-opentopo-v1',
  esri: 'point-tiles-esri-v1'
};

const MAX_TILES_PER_PROVIDER = 1200;               // entry count, not bytes
const TILE_FRESH_MS = 7 * 24 * 60 * 60 * 1000;     // revalidate tiles older than 7 days
const NETWORK_TIMEOUT_MS = 12000;
const TRIM_EVERY_N_WRITES = 25;
const CACHED_AT_HEADER = 'x-point-cached-at';

const toURL = path => new URL(path, self.registration.scope).href;
const INDEX_URL = toURL('index.html');

/* Paths referenced by the V1s index.html.
   CORE: install fails if any is missing (the app cannot run offline without them). */
const CORE_ASSETS = [
  'index.html',
  'jszip.min.js',
  'mapLibre/maplibre-gl.mjs',
  'mapLibre/maplibre-gl.css'
];
/* OPTIONAL: a missing file logs a warning but does not block installation. */
const OPTIONAL_ASSETS = [
  'manifest.webmanifest',
  'WMPcompass.png',
  'fal_logo.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/maskable-512.png'
];

const inflightTiles = new Map();
const tileWriteCounts = { opentopo: 0, esri: 0 };

/* ---------- Install / activate / messages ---------- */

self.addEventListener('install', event => {
  // No skipWaiting(): a new worker waits until every Point window is closed,
  // so an update never takes over in the middle of a survey.
  event.waitUntil(precacheApp());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(
      names
        .filter(n => n.startsWith('point-app-') && n !== APP_CACHE)
        .map(n => caches.delete(n))
    );
    await Promise.all(Object.values(TILE_CACHES).map(n => trimCache(n).catch(() => {})));
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  // Optional hook for a future "update now" button. V1s does not send this message.
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

async function precacheApp() {
  const cache = await caches.open(APP_CACHE);

  await Promise.all(CORE_ASSETS.map(async path => {
    const url = toURL(path);
    const res = await fetch(new Request(url, { cache: 'reload' }));
    if (!res.ok) throw new Error(`Precache failed (${res.status}): ${url}`);
    await cache.put(url, res);
  }));

  const results = await Promise.allSettled(OPTIONAL_ASSETS.map(async path => {
    const url = toURL(path);
    const res = await fetch(new Request(url, { cache: 'reload' }));
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${url}`);
    await cache.put(url, res);
  }));
  results.forEach(r => {
    if (r.status === 'rejected') console.warn('[Point SW] Optional asset not cached:', r.reason);
  });
}

/* ---------- Fetch routing ---------- */

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  const provider = classifyTile(url);
  if (provider) {
    event.respondWith(handleTile(event, provider));
    return;
  }

  if (url.origin !== self.location.origin) return;     // e.g. NOAA: live network only
  if (req.headers.has('range')) return;                // leave partial-content requests alone

  if (req.mode === 'navigate') {
    event.respondWith(handleNavigation(event));
    return;
  }

  if (url.pathname.endsWith('/sw.js')) return;

  if (url.pathname.endsWith('/manifest.webmanifest')) {
    event.respondWith(staleWhileRevalidateApp(event));
    return;
  }

  event.respondWith(cacheFirstApp(event));
});

/* ---------- Tile handling ---------- */

function classifyTile(url) {
  if (/^(?:[abc]\.)?tile\.opentopomap\.org$/.test(url.hostname) &&
      /^\/\d+\/\d+\/\d+\.png$/.test(url.pathname)) {
    return 'opentopo';
  }
  if (/^(?:server|services)\.arcgisonline\.com$/.test(url.hostname) &&
      url.pathname.toLowerCase().includes('/world_imagery/mapserver/tile/')) {
    return 'esri';
  }
  return null;
}

// OpenTopoMap a/b/c hosts serve identical tiles; store them under one key.
function tileKey(provider, url) {
  const u = new URL(url.href);
  u.hash = '';
  if (provider === 'opentopo') u.hostname = 'a.tile.opentopomap.org';
  return u.href;
}

function isStale(res) {
  const t = Number(res.headers.get(CACHED_AT_HEADER));
  return !Number.isFinite(t) || t <= 0 || (Date.now() - t) > TILE_FRESH_MS;
}

function isCacheableTile(res) {
  // Opaque responses cannot be inspected and are not usable by MapLibre's CORS
  // fetches, so they are never cached. Non-image bodies (captive portals) are rejected.
  return res.status === 200 &&
    (res.type === 'basic' || res.type === 'cors') &&
    /^image\//i.test(res.headers.get('content-type') || '');
}

function unavailableTile() {
  // Deliberately NOT a blank image: an uncached, unreachable tile should fail visibly.
  return new Response('Tile unavailable offline', {
    status: 504,
    statusText: 'Tile unavailable',
    headers: { 'content-type': 'text/plain' }
  });
}

async function handleTile(event, provider) {
  const request = event.request;
  const url = new URL(request.url);
  const key = tileKey(provider, url);

  try {
    const cache = await caches.open(TILE_CACHES[provider]);
    const cached = await cache.match(key);

    if (cached) {
      if (isStale(cached)) event.waitUntil(revalidateTile(provider, key, request.url));
      return cached;
    }

    const res = await fetchTile(provider, key, request.url);
    return res.clone();
  } catch (err) {
    // A no-cors <img> style request may fail the CORS fetch above; pass it through uncached.
    if (request.mode === 'no-cors') {
      try { return await fetch(request); } catch (e) { /* fall through */ }
    }
    return unavailableTile();
  }
}

function revalidateTile(provider, key, fetchUrl) {
  if (self.navigator && self.navigator.onLine === false) return Promise.resolve();
  return fetchTile(provider, key, fetchUrl).catch(() => {});
}

// Merges duplicate in-flight requests for the same tile.
function fetchTile(provider, key, fetchUrl) {
  if (inflightTiles.has(key)) return inflightTiles.get(key);

  const p = (async () => {
    const res = await fetchWithTimeout(fetchUrl);
    if (isCacheableTile(res)) await storeTile(provider, key, res.clone());
    return res;
  })().finally(() => inflightTiles.delete(key));

  inflightTiles.set(key, p);
  return p;
}

async function fetchWithTimeout(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), NETWORK_TIMEOUT_MS);
  try {
    return await fetch(url, { mode: 'cors', credentials: 'omit', signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function storeTile(provider, key, res) {
  const cacheName = TILE_CACHES[provider];
  try {
    const body = await res.blob();
    const headers = new Headers();
    headers.set('content-type', res.headers.get('content-type') || 'image/png');
    headers.set(CACHED_AT_HEADER, String(Date.now()));
    const stamped = new Response(body, { status: 200, statusText: 'OK', headers });

    const cache = await caches.open(cacheName);
    await cache.put(key, stamped);

    tileWriteCounts[provider] += 1;
    if (tileWriteCounts[provider] % TRIM_EVERY_N_WRITES === 0) {
      await trimCache(cacheName);
    }
  } catch (err) {
    // A failed cache write (e.g. quota) must never discard a usable network tile.
    console.warn('[Point SW] Tile cache write failed:', err);
    try { await trimCache(cacheName, Math.floor(MAX_TILES_PER_PROVIDER * 0.9)); } catch (e) {}
  }
}

// Removes the earliest-stored entries first (Cache keys() returns insertion order).
async function trimCache(cacheName, max = MAX_TILES_PER_PROVIDER) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  const excess = keys.length - max;
  for (let i = 0; i < excess; i++) {
    await cache.delete(keys[i]);
  }
}

/* ---------- App shell handling ---------- */

async function fetchAndCacheApp(cache, url) {
  const res = await fetch(url, { cache: 'no-cache' });
  if (res.status === 200 && res.type === 'basic' && !res.redirected) {
    await cache.put(url, res.clone());
  }
  return res;
}

function refreshQuietly(cache, url) {
  if (self.navigator && self.navigator.onLine === false) return Promise.resolve();
  return fetchAndCacheApp(cache, url).catch(() => {});
}

// Any in-scope page load (including index.html?demo) gets the cached app page.
async function handleNavigation(event) {
  const cache = await caches.open(APP_CACHE);
  const cached = await cache.match(INDEX_URL, { ignoreSearch: true });

  if (cached) {
    event.waitUntil(refreshQuietly(cache, INDEX_URL));
    return cached;
  }
  try {
    return await fetch(event.request);
  } catch (err) {
    return new Response('Point is offline and has not been cached yet. Open it once while online.', {
      status: 503,
      headers: { 'content-type': 'text/plain' }
    });
  }
}

async function staleWhileRevalidateApp(event) {
  const cache = await caches.open(APP_CACHE);
  const url = event.request.url;
  const cached = await cache.match(url);

  if (cached) {
    event.waitUntil(refreshQuietly(cache, url));
    return cached;
  }
  return fetchAndCacheApp(cache, url);
}

async function cacheFirstApp(event) {
  const cache = await caches.open(APP_CACHE);
  const cached = await cache.match(event.request);
  if (cached) return cached;

  const res = await fetch(event.request);
  if (res.status === 200 && res.type === 'basic') {
    event.waitUntil(cache.put(event.request, res.clone()).catch(() => {}));
  }
  return res;
}
