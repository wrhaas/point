/* Point V1w service worker
   Offline caching for application shell, MapLibre assets, and field map tiles.
   - Cache-first with stale-while-revalidate for map tiles (OpenTopoMap & Esri Satellite).
   - Pre-caches core app shell for full offline PWA execution.
*/

const VERSION = 'v1w';
const APP_CACHE = `point-app-${VERSION}`;
const TILE_CACHE_OPENTOPO = 'point-tiles-opentopo-v1';
const TILE_CACHE_ESRI = 'point-tiles-esri-v1';
const MAX_TILES_PER_CACHE = 1200;
const TILE_STALE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

const SHELL_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './jszip.min.js',
  './WMPcompass.png',
  './fal_logo.png',
  './mapLibre/maplibre-gl.mjs',
  './mapLibre/maplibre-gl.css',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(APP_CACHE).then(cache => {
      return Promise.allSettled(
        SHELL_ASSETS.map(url =>
          fetch(url, { cache: 'reload' }).then(res => {
            if (res.ok) return cache.put(url, res);
            console.warn(`Optional asset failed to precache: ${url} (${res.status})`);
          }).catch(err => console.warn(`Optional asset offline/missing: ${url}`, err))
        )
      );
    })
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => {
      return Promise.all(
        keys.map(key => {
          if (key.startsWith('point-app-') && key !== APP_CACHE) {
            console.log('Removing old app cache:', key);
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

function isTileRequest(url) {
  return url.hostname.includes('tile.opentopomap.org') ||
         url.hostname.includes('services.arcgisonline.com') ||
         url.hostname.includes('server.arcgisonline.com');
}

function getTileCacheName(url) {
  if (url.hostname.includes('tile.opentopomap.org')) return TILE_CACHE_OPENTOPO;
  if (url.hostname.includes('arcgisonline.com')) return TILE_CACHE_ESRI;
  return null;
}

async function handleTileFetch(request) {
  const url = new URL(request.url);
  const cacheName = getTileCacheName(url);
  if (!cacheName) return fetch(request);

  const cache = await caches.open(cacheName);
  const cachedResponse = await cache.match(request);

  if (cachedResponse) {
    // Serve cached tile immediately (Cache-First)
    // Check if stale; if so, revalidate in background (Stale-While-Revalidate)
    const dateHeader = cachedResponse.headers.get('date');
    const cachedTime = dateHeader ? new Date(dateHeader).getTime() : 0;
    if (!cachedTime || (Date.now() - cachedTime > TILE_STALE_MS)) {
      fetch(request).then(networkResponse => {
        if (networkResponse && networkResponse.ok) {
          cache.put(request, networkResponse.clone());
        }
      }).catch(()=>{});
    }
    return cachedResponse;
  }

  // Not in cache: fetch from network, cache, and return
  try {
    const networkResponse = await fetch(request);
    if (networkResponse && networkResponse.ok) {
      cache.put(request, networkResponse.clone());
      trimTileCache(cache, MAX_TILES_PER_CACHE).catch(()=>{});
    }
    return networkResponse;
  } catch (err) {
    return new Response('', { status: 408, statusText: 'Tile Request Offline' });
  }
}

async function trimTileCache(cache, maxItems) {
  const keys = await cache.keys();
  if (keys.length > maxItems) {
    const removeCount = keys.length - maxItems;
    for (let i = 0; i < removeCount; i++) {
      await cache.delete(keys[i]);
    }
  }
}

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);

  // Bypass non-GET requests
  if (request.method !== 'GET') return;

  // Tile URL handler: Cache-First / Stale-While-Revalidate
  if (isTileRequest(url)) {
    event.respondWith(handleTileFetch(request));
    return;
  }

  // Application Shell: Cache-First with Network Fallback
  event.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;
      return fetch(request).then(res => {
        if (res.ok && url.origin === location.origin) {
          const clone = res.clone();
          caches.open(APP_CACHE).then(cache => cache.put(request, clone));
        }
        return res;
      }).catch(() => {
        if (request.mode === 'navigate') {
          return caches.match('./index.html');
        }
      });
    })
  );
});
