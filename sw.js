/* Point V1o service worker
 * App assets: cache-first. HTML: stale-while-revalidate.
 * OpenTopoMap / Esri raster tiles: stale-while-revalidate (cached first).
 * NOAA and unrelated requests: not intercepted.
 * HTTPS or localhost required. No bulk tile downloading is implemented.
 */
'use strict';

const VERSION = 'v1o-tiles-1';
const APP_PREFIX = 'point-app-';
const TILE_PREFIX = 'point-tiles-';
const APP_CACHE = APP_PREFIX + VERSION;
// Keep tiles across app updates. Change only when tile cache format changes.
const TILE_CACHE = TILE_PREFIX + 'v1';
// Conservative limit: opaque responses can consume substantial quota.
const MAX_TILE_ENTRIES = 160;
const MAX_RUNTIME_ASSETS = 120;
const BASE = self.registration.scope;
const localURL = path => new URL(path, BASE).href;
const INDEX_URL = localURL('index.html');
const REQUIRED = [INDEX_URL];
const OPTIONAL = [
  'manifest.webmanifest', 'jszip.min.js', 'WMPcompass.png',
  'fal_logo.png', 'icons/icon-192.png',
  'mapLibre/maplibre-gl.css', 'mapLibre/maplibre-gl.mjs'
].map(localURL);
const PINNED = new Set([...REQUIRED, ...OPTIONAL]);
const inflightTiles = new Map();
let maintenance = Promise.resolve();

function tileURL(url) {
  if (url.protocol !== 'https:') return false;
  const topo = /^(?:[abc]\.)?tile\.opentopomap\.org$/i.test(url.hostname)
    && /^\/\d+\/\d+\/\d+\.png$/.test(url.pathname);
  const esri = url.hostname === 'server.arcgisonline.com'
    && /^\/ArcGIS\/rest\/services\/World_Imagery\/MapServer\/tile\/\d+\/\d+\/\d+\/?$/i.test(url.pathname);
  return topo || esri;
}

// OpenTopoMap subdomains serve the same tiles; canonicalize only the cache key.
// Fetches still use the original request, retaining its mode/credentials.
function tileKey(url) {
  const key = new URL(url.href);
  if (/^(?:[abc]\.)?tile\.opentopomap\.org$/i.test(key.hostname)) {
    key.hostname = 'a.tile.opentopomap.org';
  }
  // Preserve query parameters so distinct provider variants cannot collide.
  return key.href;
}

function cacheable(response, allowOpaque = false) {
  return !!response && (response.ok || (allowOpaque && response.type === 'opaque'));
}

function trim(cacheName, maxEntries, pinned = new Set()) {
  const job = maintenance.catch(() => {}).then(async () => {
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();
    let excess = keys.length - maxEntries;
    for (const key of keys) {
      if (excess <= 0) break;
      if (!pinned.has(key.url)) {
        await cache.delete(key);
        excess--;
      }
    }
  });
  maintenance = job.catch(() => {});
  return job;
}

async function storeTile(key, response) {
  try {
    const cache = await caches.open(TILE_CACHE);
    await cache.put(key, response.clone());
    await trim(TILE_CACHE, MAX_TILE_ENTRIES);
  } catch (err) {
    // Storage errors must never turn a successful network fetch into a failure.
    console.warn('[Point SW] Tile cache write failed:', err);
    // Free some room for later requests without deleting the entire field cache.
    try { await trim(TILE_CACHE, Math.floor(MAX_TILE_ENTRIES / 2)); } catch (_) {}
  }
}

async function refreshTile(request, key) {
  // Deduplicate simultaneous revalidations for the same tile.
  if (inflightTiles.has(key)) return (await inflightTiles.get(key)).clone();
  const task = (async () => {
    const response = await fetch(request);
    if (cacheable(response, true)) await storeTile(key, response);
    return response;
  })();
  inflightTiles.set(key, task);
  try { return (await task).clone(); }
  finally { inflightTiles.delete(key); }
}

function unavailableTile() {
  // Deliberately non-cacheable. A visible placeholder, not fabricated map data.
  return new Response(
    '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256"><rect width="256" height="256" fill="#171510"/><path d="M0 0L256 256M256 0L0 256" stroke="#393327"/><text x="128" y="123" text-anchor="middle" fill="#b9aa8c" font-family="sans-serif" font-size="13">Map tile unavailable</text><text x="128" y="143" text-anchor="middle" fill="#b9aa8c" font-family="sans-serif" font-size="11">Not cached for offline use</text></svg>',
    { status: 200, headers: { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'no-store' } }
  );
}

async function cachedTile(request, url, event) {
  const key = tileKey(url);
  let cached;
  try { cached = await (await caches.open(TILE_CACHE)).match(key); } catch (_) {}
  // Start work synchronously within the fetch event's lifetime (see handler).
  const refresh = refreshTile(request, key);
  event.waitUntil(refresh.then(() => {}, () => {}));
  if (cached) return cached;
  try {
    const response = await refresh;
    return cacheable(response, true) ? response : unavailableTile();
  } catch (_) { return unavailableTile(); }
}

async function saveAsset(key, response) {
  if (!cacheable(response) || response.type === 'opaque') return;
  try {
    const cache = await caches.open(APP_CACHE);
    await cache.put(key, response.clone());
    await trim(APP_CACHE, MAX_RUNTIME_ASSETS, PINNED);
  } catch (err) { console.warn('[Point SW] App cache write failed:', err); }
}

async function cacheFirstAsset(request) {
  try {
    const cached = await (await caches.open(APP_CACHE)).match(request);
    if (cached) return cached;
  } catch (_) {}
  const response = await fetch(request);
  await saveAsset(request, response);
  return response;
}

function offlinePage() {
  return new Response('Point is unavailable offline. Connect once and reload to cache the application.', {
    status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' }
  });
}

async function htmlResponse(request, event) {
  const url = new URL(request.url);
  // Cache the shared app shell independently of ?demo and other query strings.
  const isShell = url.pathname === new URL(INDEX_URL).pathname
    || url.pathname === new URL(BASE).pathname;
  const key = isShell ? INDEX_URL : request;
  let cached;
  try { cached = await (await caches.open(APP_CACHE)).match(key); } catch (_) {}
  const refresh = (async () => {
    const response = await fetch(request);
    if (response.ok && (response.headers.get('Content-Type') || '').includes('text/html')) {
      await saveAsset(key, response);
    }
    return response;
  })();
  event.waitUntil(refresh.then(() => {}, () => {}));
  if (cached) return cached;
  try { return await refresh; } catch (_) { return offlinePage(); }
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(APP_CACHE);
    // Fail installation if the core HTML cannot be cached.
    for (const url of REQUIRED) {
      const response = await fetch(new Request(url, { cache: 'reload' }));
      if (!response.ok) throw new Error('Required app shell unavailable: ' + url);
      await cache.put(url, response);
    }
    // Missing optional assets do not abort installation. Inspect failures before field use.
    await Promise.all(OPTIONAL.map(async url => {
      try {
        const response = await fetch(new Request(url, { cache: 'reload' }));
        if (!response.ok) throw new Error('HTTP ' + response.status);
        await cache.put(url, response);
      } catch (err) { console.warn('[Point SW] Asset not precached:', url, err); }
    }));
    // Intentionally do not skipWaiting: avoid changing code during a survey.
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name =>
      (name.startsWith(APP_PREFIX) && name !== APP_CACHE)
      || (name.startsWith(TILE_PREFIX) && name !== TILE_CACHE)
    ).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  const url = new URL(request.url);
  if (tileURL(url)) {
    // Keep the entire handler alive, including cache lookup and background work.
    const response = cachedTile(request, url, event);
    event.respondWith(response);
    event.waitUntil(response.then(() => {}, () => {}));
    return;
  }
  if (url.origin !== self.location.origin || !url.href.startsWith(BASE)) return;
  if (request.mode === 'navigate') {
    const response = htmlResponse(request, event);
    event.respondWith(response);
    event.waitUntil(response.then(() => {}, () => {}));
    return;
  }
  if (['script', 'style', 'image', 'font', 'manifest', 'worker', 'sharedworker'].includes(request.destination)
      || /\.(?:m?js|css|png|jpe?g|webp|gif|svg|ico|woff2?|ttf|webmanifest|wasm)$/i.test(url.pathname)) {
    event.respondWith(cacheFirstAsset(request));
  }
  // No caching of exports, project files, NOAA requests, or arbitrary API responses.
});

self.addEventListener('message', event => {
  // Optional future UI hook. Only send after saving/exporting current work.
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});
