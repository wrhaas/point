/* Point V1u service worker
 * App shell : cache-first (index.html is stale-while-revalidate)
 * Map tiles : cache-first + stale-while-revalidate for OpenTopoMap and Esri World Imagery
 * Everything else (e.g. the NOAA declination lookup) is not intercepted.
 */
'use strict';

const VERSION = 'v1u';
const APP_CACHE = `point-app-${VERSION}`;
const TILE_CACHES = {
  opentopo: 'point-tiles-opentopo-v1',   // not tied to app version: saved maps survive updates
  esri: 'point-tiles-esri-v1'
};
const MAX_TILES_PER_PROVIDER = 1200;
const TILE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // older tiles are refreshed in the background
const FETCH_TIMEOUT_MS = 12000;
const TRIM_EVERY_N_WRITES = 20;
const CACHED_AT_HEADER = 'x-point-cached-at';

/* If any REQUIRED asset is missing, installation fails (so a half-working offline app is never activated). */
const REQUIRED_ASSETS = [
  './',
  './index.html',
  './jszip.min.js',
  './mapLibre/maplibre-gl.mjs',
  './mapLibre/maplibre-gl.css'
];
/* Missing OPTIONAL assets only log a warning. */
const OPTIONAL_ASSETS = [
  './manifest.webmanifest',
  './WMPcompass.png',
  './fal_logo.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png'
];

/* ---------- Install / activate ---------- */
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(APP_CACHE);
    await Promise.all(REQUIRED_ASSETS.map(u => cache.add(new Request(u, { cache: 'reload' }))));
    await Promise.all(OPTIONAL_ASSETS.map(u =>
      cache.add(new Request(u, { cache: 'reload' }))
        .catch(err => console.warn('[Point SW] optional asset not cached:', u, err && err.message))
    ));
    /* No skipWaiting(): a new worker waits until all Point windows close, so it cannot swap in mid-survey. */
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keep = new Set([APP_CACHE, ...Object.values(TILE_CACHES)]);
    const names = await caches.keys();
    await Promise.all(names
      .filter(n => n.startsWith('point-app-') && !keep.has(n))   // only old app caches; tile caches are kept
      .map(n => caches.delete(n)));
    await Promise.all(Object.values(TILE_CACHES).map(trimCache));
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting(); // optional hook; V1u does not call it
});

/* ---------- Tile classification ---------- */
function classifyTile(url) {
  if (url.protocol !== 'https:') return null;
  const host = url.hostname.toLowerCase();

  if (/^[abc]\.tile\.opentopomap\.org$/.test(host)) {
    const m = url.pathname.match(/^\/(\d+)\/(\d+)\/(\d+)\.png$/);
    if (m) return { provider: 'opentopo', key: `https://tile.opentopomap.org/${m[1]}/${m[2]}/${m[3]}.png` }; // a/b/c share one key
  }
  if (host === 'server.arcgisonline.com' || host === 'services.arcgisonline.com') {
    const m = url.pathname.match(/^\/ArcGIS\/rest\/services\/World_Imagery\/MapServer\/tile\/(\d+)\/(\d+)\/(\d+)$/i);
    if (m) return { provider: 'esri', key: `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${m[1]}/${m[2]}/${m[3]}` };
  }
  return null;
}

/* ---------- Fetch routing ---------- */
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  const tile = classifyTile(url);
  if (tile) { event.respondWith(handleTile(event, url, tile)); return; }

  if (url.origin !== self.location.origin) return;          // NOAA etc.: always live network
  if (url.pathname.endsWith('/sw.js')) return;
  if (req.headers.has('range')) return;

  if (req.mode === 'navigate') { event.respondWith(handleNavigation(event, req)); return; }
  event.respondWith(cacheFirst(req));
});

/* ---------- Tiles: cache-first, stale-while-revalidate when old ---------- */
const inflight = new Map();
const writeCounts = { opentopo: 0, esri: 0 };

function tileStale(res) {
  const t = Number(res.headers.get(CACHED_AT_HEADER));
  return !t || (Date.now() - t) > TILE_MAX_AGE_MS;
}

function tileCacheable(res) {
  if (!res || res.status !== 200 || res.type === 'opaque') return false;
  return /^image\//i.test(res.headers.get('content-type') || '');   // rejects captive-portal HTML
}

async function stampResponse(res) {
  const headers = new Headers(res.headers);
  headers.set(CACHED_AT_HEADER, String(Date.now()));
  return new Response(await res.blob(), { status: res.status, statusText: res.statusText, headers });
}

function tileUnavailable() {
  return new Response('', { status: 504, statusText: 'Tile not cached and network unavailable' });
}

function fetchAndStoreTile(cache, url, tile) {
  let p = inflight.get(tile.key);
  if (p) return p;
  p = (async () => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
    let res;
    try {
      res = await fetch(url.href, { mode: 'cors', credentials: 'omit', signal: ctrl.signal });
    } catch (e) {
      return null;                                           // offline / timeout
    } finally {
      clearTimeout(timer);
    }
    if (!tileCacheable(res)) return res;                    // 404/429/HTML: pass through uncached, so real errors stay visible
    try {                                                    // a cache-write failure must not discard a good tile
      await cache.put(new Request(tile.key), await stampResponse(res.clone()));
      if (++writeCounts[tile.provider] % TRIM_EVERY_N_WRITES === 0) trimCache(TILE_CACHES[tile.provider]).catch(() => {});
    } catch (e) {
      console.warn('[Point SW] tile cache write failed:', e && e.message);
    }
    return res;
  })().finally(() => inflight.delete(tile.key));
  inflight.set(tile.key, p);
  return p;
}

async function handleTile(event, url, tile) {
  const cache = await caches.open(TILE_CACHES[tile.provider]);
  const cached = await cache.match(new Request(tile.key));
  if (cached) {
    if (tileStale(cached)) event.waitUntil(fetchAndStoreTile(cache, url, tile).catch(() => {}));  // revalidate in background
    return cached;
  }
  const res = await fetchAndStoreTile(cache, url, tile);
  return res ? res.clone() : tileUnavailable();
}

async function trimCache(name) {
  const cache = await caches.open(name);
  const keys = await cache.keys();
  const extra = keys.length - MAX_TILES_PER_PROVIDER;
  for (let i = 0; i < extra; i++) await cache.delete(keys[i]);   // oldest stored entries first
}

/* ---------- App shell ---------- */
async function cacheFirst(req) {
  const cache = await caches.open(APP_CACHE);
  const hit = await cache.match(req);
  if (hit) return hit;
  try {
    const res = await fetch(req);
    if (res.ok && res.type === 'basic') cache.put(req, res.clone()).catch(() => {});
    return res;
  } catch (e) {
    return new Response('Offline and not cached.', { status: 503, headers: { 'Content-Type': 'text/plain' } });
  }
}

async function handleNavigation(event, req) {
  const cache = await caches.open(APP_CACHE);
  const cached = (await cache.match(req, { ignoreSearch: true }))   // ?demo still resolves
    || (await cache.match('./index.html'))
    || (await cache.match('./'));

  const update = fetch(req).then(async res => {
    if (res.ok && res.type === 'basic') {
      await cache.put('./index.html', res.clone());
      await cache.put('./', res.clone());
    }
    return res;
  }).catch(() => null);

  if (cached) { event.waitUntil(update); return cached; }
  const res = await update;
  return res || new Response('Point is offline and has not been cached yet. Open it once online.',
    { status: 503, headers: { 'Content-Type': 'text/plain' } });
}
