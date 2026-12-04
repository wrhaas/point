/* ==========================================================================
   Point V1q service worker
   Forager Archaeology Lab

   Strategies
   - OpenTopoMap + Esri World Imagery tiles:
       Cache-first. A cached tile is always served immediately. If it is older
       than TILE_FRESH_MS (or its age is unknown) it is refreshed in the
       background (stale-while-revalidate). Uncached tiles go to the network and
       are stored on success.
   - App entry page (index.html) and manifest: stale-while-revalidate.
   - Other same-origin app files (JS, CSS, images, MapLibre): cache-first.
   - Everything else (e.g. the NOAA declination request): NOT intercepted.

   Deployment notes
   - Place this file beside index.html and serve over HTTPS (or localhost).
   - Bump APP_VERSION whenever any cache-first app file changes.
   - The new worker waits instead of activating mid-survey. It takes over after
     all Point tabs/windows are closed (or if a page posts {type:'SKIP_WAITING'}).
   ========================================================================== */
'use strict';

/* ---------- Configuration ---------- */

const APP_VERSION = 'v1q-1';
const APP_CACHE = `point-app-${APP_VERSION}`;

/* Tiles younger than this are served from cache with no network request.
   Older tiles are still served from cache first, then refreshed in the background. */
const TILE_FRESH_MS = 7 * 24 * 60 * 60 * 1000;
const TILE_NETWORK_TIMEOUT_MS = 12000;
const TILE_TRIM_EVERY_N_PUTS = 25;
const TILE_CACHED_AT_HEADER = 'x-point-cached-at';

/* Files referenced by index.html. If a REQUIRED file cannot be fetched, the
   install fails (the previous worker stays active) rather than leaving a
   silently broken offline app. */
const REQUIRED_ASSETS = [
  './index.html',
  './manifest.webmanifest',
  './jszip.min.js',
  './mapLibre/maplibre-gl.mjs',
  './mapLibre/maplibre-gl.css',
  './WMPcompass.png'
];
const OPTIONAL_ASSETS = [
  './fal_logo.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png'
];

/* One cache per provider so a large satellite session cannot evict the topo
   tiles (and vice versa). Tile caches are NOT tied to APP_VERSION, so cached
   maps survive app updates. */
const TILE_PROVIDERS = [
  {
    name: 'opentopomap',
    cacheName: 'point-tiles-opentopomap-v1',
    maxEntries: 1200,
    match: u =>
      /^(?:[abc]\.)?tile\.opentopomap\.org$/i.test(u.hostname) &&
      /^\/\d{1,2}\/\d+\/\d+\.png$/.test(u.pathname),
    /* a/b/c subdomains serve identical tiles; store them under one key */
    key: u => `https://tile.opentopomap.org${u.pathname}`
  },
  {
    name: 'esri-world-imagery',
    cacheName: 'point-tiles-esri-v1',
    maxEntries: 1200,
    match: u =>
      /^(?:server|services)\.arcgisonline\.com$/i.test(u.hostname) &&
      /^\/ArcGIS\/rest\/services\/World_Imagery\/MapServer\/tile\/\d{1,2}\/\d+\/\d+$/i.test(u.pathname),
    key: u => `https://server.arcgisonline.com${u.pathname}`
  }
];

/* ---------- Helpers ---------- */

const SCOPE = self.registration.scope;
const toURL = path => new URL(path, SCOPE).href;
const INDEX_URL = toURL('./index.html');
const MANIFEST_URL = toURL('./manifest.webmanifest');
const SW_PATH = new URL('./sw.js', SCOPE).pathname;
const SCOPE_PATH = new URL(SCOPE).pathname;

const inflightTiles = new Map();   // tile key -> { network, settled }
const putCounters = new Map();     // provider name -> puts since last trim
const trimsRunning = new Set();    // provider names currently trimming

function matchProvider(url) {
  for (const p of TILE_PROVIDERS) {
    if (p.match(url)) return p;
  }
  return null;
}

function isAppEntry(url) {
  return url.pathname === SCOPE_PATH || url.pathname === new URL(INDEX_URL).pathname;
}

function unavailableTile() {
  return new Response(null, {
    status: 504,
    statusText: 'Tile unavailable offline',
    headers: { 'x-point-offline': '1' }
  });
}

/* ---------- Install / activate ---------- */

async function precacheOne(cache, path) {
  const url = toURL(path);
  const res = await fetch(new Request(url, { cache: 'reload' }));
  if (!res.ok) throw new Error(`Precache failed (${res.status}): ${url}`);
  await cache.put(url, res);
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(APP_CACHE);
    // Required: any failure rejects and aborts installation.
    await Promise.all(REQUIRED_ASSETS.map(p => precacheOne(cache, p)));
    // Optional: failures only warn.
    const results = await Promise.allSettled(OPTIONAL_ASSETS.map(p => precacheOne(cache, p)));
    results.forEach((r, i) => {
      if (r.status === 'rejected') console.warn('Point SW: optional asset not cached:', OPTIONAL_ASSETS[i], r.reason);
    });
    // Intentionally no skipWaiting(): do not replace a worker mid-survey.
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    // Remove superseded APP caches only. Tile caches are deliberately kept.
    const names = await caches.keys();
    await Promise.all(
      names
        .filter(n => n.startsWith('point-app-') && n !== APP_CACHE)
        .map(n => caches.delete(n))
    );
    await self.clients.claim();
    for (const p of TILE_PROVIDERS) {
      await trimTileCache(p).catch(() => {});
    }
  })());
});

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

/* ---------- Tile strategy ---------- */

function isStorableTile(res) {
  if (!res || res.type === 'opaque') return false;   // never cache opaque responses
  if (res.status !== 200) return false;               // no 404/204/5xx tiles
  const ct = res.headers.get('content-type') || '';
  return ct === '' || ct.toLowerCase().startsWith('image/');  // reject captive-portal HTML
}

function isStaleTile(cached) {
  const t = Number(cached.headers.get(TILE_CACHED_AT_HEADER));
  return !t || (Date.now() - t) > TILE_FRESH_MS;
}

async function trimTileCache(provider, target = provider.maxEntries) {
  if (trimsRunning.has(provider.name)) return;
  trimsRunning.add(provider.name);
  try {
    const cache = await caches.open(provider.cacheName);
    const keys = await cache.keys();
    const excess = keys.length - target;
    // cache.keys() generally returns oldest-stored first: approximate FIFO, not true LRU.
    for (let i = 0; i < excess; i++) await cache.delete(keys[i]);
  } finally {
    trimsRunning.delete(provider.name);
  }
}

async function putTile(provider, key, response) {
  const body = await response.blob();
  const headers = new Headers(response.headers);
  headers.delete('content-encoding');
  headers.delete('content-length');
  headers.set(TILE_CACHED_AT_HEADER, String(Date.now()));
  const cache = await caches.open(provider.cacheName);
  try {
    await cache.put(key, new Response(body, { status: 200, statusText: 'OK', headers }));
  } catch (err) {
    // Typically quota exceeded: free space and skip this tile.
    await trimTileCache(provider, Math.floor(provider.maxEntries * 0.8)).catch(() => {});
    return;
  }
  const n = (putCounters.get(provider.name) || 0) + 1;
  if (n >= TILE_TRIM_EVERY_N_PUTS) {
    putCounters.set(provider.name, 0);
    await trimTileCache(provider).catch(() => {});
  } else {
    putCounters.set(provider.name, n);
  }
}

/* One network request per tile key at a time. `network` resolves to a Response
   (never consumed; callers must clone it) or null on failure. `settled` resolves
   after the tile has been stored, for event.waitUntil(). */
function startTileFetch(url, provider, key) {
  const existing = inflightTiles.get(key);
  if (existing) return existing;

  const entry = {};
  entry.network = (async () => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TILE_NETWORK_TIMEOUT_MS);
    try {
      // Clean CORS request so page-side aborts (map panning) do not cancel the cache refresh.
      return await fetch(new Request(url, {
        mode: 'cors',
        credentials: 'omit',
        cache: 'no-cache',
        signal: ctrl.signal
      }));
    } catch (err) {
      return null;
    } finally {
      clearTimeout(timer);
    }
  })();

  entry.settled = entry.network
    .then(async res => {
      if (isStorableTile(res)) await putTile(provider, key, res.clone());
    })
    .catch(() => {})
    .finally(() => inflightTiles.delete(key));

  inflightTiles.set(key, entry);
  return entry;
}

async function handleTile(event, provider, key) {
  const cache = await caches.open(provider.cacheName);
  const cached = await cache.match(key, { ignoreVary: true });

  if (cached) {
    if (isStaleTile(cached)) {
      const refresh = startTileFetch(event.request.url, provider, key);
      event.waitUntil(refresh.settled);   // background revalidation
    }
    return cached;
  }

  const entry = startTileFetch(event.request.url, provider, key);
  event.waitUntil(entry.settled);
  const res = await entry.network;
  return res ? res.clone() : unavailableTile();
}

/* ---------- App-shell strategies ---------- */

async function refreshAppAsset(cache, url) {
  try {
    const res = await fetch(url, { cache: 'no-cache' });
    if (res.ok && res.type === 'basic') await cache.put(url, res.clone());
    return res;
  } catch (err) {
    return null;
  }
}

async function staleWhileRevalidateEntry(event) {
  const cache = await caches.open(APP_CACHE);
  const cached = await cache.match(INDEX_URL);
  if (cached) {
    event.waitUntil(refreshAppAsset(cache, INDEX_URL));
    return cached;
  }
  const res = await refreshAppAsset(cache, INDEX_URL);
  return res || new Response(
    'Point is offline and has not been cached yet. Reconnect and reload once.',
    { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
  );
}

async function staleWhileRevalidateAsset(event, url) {
  const cache = await caches.open(APP_CACHE);
  const cached = await cache.match(url);
  if (cached) {
    event.waitUntil(refreshAppAsset(cache, url));
    return cached;
  }
  const res = await refreshAppAsset(cache, url);
  return res || Response.error();
}

async function cacheFirstAsset(event) {
  const cache = await caches.open(APP_CACHE);
  const cached = await cache.match(event.request);
  if (cached) return cached;
  try {
    const res = await fetch(event.request);
    if (res.ok && res.type === 'basic') {
      const copy = res.clone();
      event.waitUntil(cache.put(event.request, copy).catch(() => {}));
    }
    return res;
  } catch (err) {
    return Response.error();
  }
}

/* ---------- Fetch router ---------- */

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  const url = new URL(request.url);

  // 1) Map tiles (cross-origin)
  const provider = matchProvider(url);
  if (provider) {
    event.respondWith(
      handleTile(event, provider, provider.key(url)).catch(unavailableTile)
    );
    return;
  }

  // 2) Never touch other cross-origin traffic (NOAA declination, etc.)
  if (url.origin !== self.location.origin) return;

  // 3) Never intercept the worker script itself
  if (url.pathname === SW_PATH) return;

  // 4) App entry page
  if (request.mode === 'navigate') {
    if (isAppEntry(url)) event.respondWith(staleWhileRevalidateEntry(event));
    return;
  }

  // 5) Manifest: stale-while-revalidate
  if (url.href === MANIFEST_URL) {
    event.respondWith(staleWhileRevalidateAsset(event, MANIFEST_URL));
    return;
  }

  // 6) Everything else same-origin: cache-first
  event.respondWith(cacheFirstAsset(event));
});
