/* Point V1r service worker.
 * Tiles: cache-first; refresh cached tiles older than seven days in background.
 * HTML/manifest: stale-while-revalidate. Other same-origin assets: cache-first.
 * Change APP_VERSION when cache-first application assets change.
 * Tile caches survive application updates.
 */
'use strict';
const APP_VERSION = 'v1r';
const APP_CACHE_PREFIX = 'point-app-';
const APP_CACHE = APP_CACHE_PREFIX + APP_VERSION;
const TILE_MAX_ENTRIES = 1200;
const TILE_REFRESH_AFTER_MS = 7 * 24 * 60 * 60 * 1000;
const TILE_NETWORK_TIMEOUT_MS = 12000;
const TILE_TRIM_EVERY = 25;
const NETWORK_BACKOFF_MS = 60000;
const CACHED_AT_HEADER = 'sw-cached-at';
const INDEX_URL = new URL('./index.html', self.location).href;
const APP_ASSETS = [
  './manifest.webmanifest', './jszip.min.js',
  './mapLibre/maplibre-gl.mjs', './mapLibre/maplibre-gl.css',
  './WMPcompass.png', './fal_logo.png',
  './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png'
];
const TILE_PROVIDERS = [
  {
    id: 'opentopo', cacheName: 'point-tiles-opentopo-v1',
    match: url => /^([abc]\.)?tile\.opentopomap\.org$/.test(url.hostname),
    normalize: url => {
      const u = new URL(url.href);
      u.hostname = 'a.tile.opentopomap.org';
      return u.href;
    }
  },
  {
    id: 'esri', cacheName: 'point-tiles-esri-v1',
    match: url =>
      (url.hostname === 'server.arcgisonline.com' || url.hostname === 'services.arcgisonline.com') &&
      url.pathname.includes('/World_Imagery/MapServer/tile/'),
    normalize: url => {
      const u = new URL(url.href);
      u.hostname = 'server.arcgisonline.com';
      return u.href;
    }
  }
];
const inflight = new Map();
const writeCounts = {};
let networkDownUntil = 0;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(APP_CACHE);
    await cache.add(new Request(INDEX_URL, { cache: 'reload' }));
    const urls = APP_ASSETS.map(p => new URL(p, self.location).href);
    const results = await Promise.allSettled(
      urls.map(u => cache.add(new Request(u, { cache: 'reload' })))
    );
    const failed = urls.filter((u, i) => results[i].status === 'rejected');
    if (failed.length) console.warn('[Point SW] Could not precache (check paths):', failed);
    // Updates wait instead of replacing the worker during an active survey.
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter(n => n.startsWith(APP_CACHE_PREFIX) && n !== APP_CACHE)
      .map(n => caches.delete(n)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const provider = TILE_PROVIDERS.find(p => p.match(url));
  if (provider) {
    event.respondWith(handleTile(event, provider));
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/sw.js')) return;
  if (req.mode === 'navigate') {
    event.respondWith(handleNavigation(event));
    return;
  }
  event.respondWith(handleStatic(event));
});

async function handleTile(event, provider) {
  const request = event.request;
  const key = new Request(provider.normalize(new URL(request.url)));
  const cache = await caches.open(provider.cacheName);
  const cached = await cache.match(key, { ignoreVary: true });
  if (cached) {
    if (isStale(cached)) {
      event.waitUntil(fetchTile(provider, key, request, true).catch(() => null));
    }
    return cached;
  }
  const res = await fetchTile(provider, key, request, false);
  if (res) return res.clone();
  return new Response(null, {
    status: 504, statusText: 'Tile not cached and network unavailable'
  });
}

function isStale(res) {
  const t = Number(res.headers.get(CACHED_AT_HEADER));
  return !Number.isFinite(t) || t <= 0 || Date.now() - t > TILE_REFRESH_AFTER_MS;
}
function isImageResponse(res) {
  return (res.headers.get('content-type') || '').toLowerCase().startsWith('image/');
}

// Callers clone the returned response before consuming it.
function fetchTile(provider, key, request, background) {
  const id = key.url;
  if (inflight.has(id)) return inflight.get(id);
  if (background && Date.now() < networkDownUntil) return Promise.resolve(null);
  const p = (async () => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TILE_NETWORK_TIMEOUT_MS);
    try {
      const res = await fetch(request.url, {
        mode: 'cors', credentials: 'omit', signal: ctrl.signal
      });
      networkDownUntil = 0;
      if (res.status !== 200) return res;
      if (!isImageResponse(res)) return null;
      try {
        await storeTile(provider, key, res.clone());
      } catch (err) {
        console.warn('[Point SW] Tile cache write failed:', err);
      }
      return res;
    } catch (err) {
      networkDownUntil = Date.now() + NETWORK_BACKOFF_MS;
      return null;
    } finally {
      clearTimeout(timer);
      inflight.delete(id);
    }
  })();
  inflight.set(id, p);
  return p;
}

async function storeTile(provider, key, res) {
  const body = await res.blob();
  const headers = new Headers({
    'Content-Type': res.headers.get('content-type'),
    [CACHED_AT_HEADER]: String(Date.now())
  });
  const cache = await caches.open(provider.cacheName);
  await cache.put(key, new Response(body, { status: 200, statusText: 'OK', headers }));
  const n = (writeCounts[provider.id] = (writeCounts[provider.id] || 0) + 1);
  if (n === 1 || n % TILE_TRIM_EVERY === 0) await trimCache(cache);
}

// Periodic insertion-order eviction, not true LRU. The limit may briefly be exceeded.
async function trimCache(cache) {
  const keys = await cache.keys();
  const excess = keys.length - TILE_MAX_ENTRIES;
  for (let i = 0; i < excess; i++) await cache.delete(keys[i]);
}

async function handleNavigation(event) {
  const cache = await caches.open(APP_CACHE);
  const cached = await cache.match(event.request, { ignoreSearch: true }) ||
    await cache.match(INDEX_URL, { ignoreSearch: true });
  const refresh = (async () => {
    const res = await fetch(INDEX_URL, { cache: 'no-cache' });
    if (res.ok && !res.redirected) await cache.put(INDEX_URL, res.clone());
    return res;
  })();
  if (cached) {
    event.waitUntil(refresh.catch(() => null));
    return cached;
  }
  try {
    const res = await refresh;
    if (res.ok) return res;
  } catch (err) { /* Use network fallback below. */ }
  try {
    return await fetch(event.request);
  } catch (err) {
    return new Response(
      'Point is offline and the app has not been cached yet. Reconnect, load the app once, then reload.',
      { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
    );
  }
}

async function handleStatic(event) {
  const req = event.request;
  const url = new URL(req.url);
  const cache = await caches.open(APP_CACHE);
  const cached = await cache.match(req);
  const swr = /\/manifest\.webmanifest$/.test(url.pathname);
  if (cached) {
    if (swr) {
      event.waitUntil(fetch(req, { cache: 'no-cache' })
        .then(res => res.ok && res.type === 'basic' ? cache.put(req, res) : null)
        .catch(() => null));
    }
    return cached;
  }
  try {
    const res = await fetch(req);
    if (res.ok && res.type === 'basic') {
      event.waitUntil(cache.put(req, res.clone()).catch(() => null));
    }
    return res;
  } catch (err) {
    return new Response('Offline and not cached: ' + url.pathname, {
      status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' }
    });
  }
}
