/*
  Point V1m Service Worker
  Forager Archaeology Lab

  Strategy overview:
  1. App shell: Cache-first with update on install.
  2. Navigation requests: Network-first, fallback to cached index.html.
  3. Static local assets: Cache-first.
  4. Map tiles:
     - OpenTopoMap hiking tiles: Cache-first + stale-while-revalidate refresh.
     - Esri World Imagery satellite tiles: Cache-first + stale-while-revalidate refresh.

  Tile behavior:
  - If a tile has been viewed before, it can be served offline from cache.
  - If online, the cached tile is returned immediately and refreshed in the background.
  - If no cached tile exists and the network is unavailable, the request fails silently;
    MapLibre will continue showing the map background and any local project markers.
*/

const CACHE_VERSION = "v1";
const APP_CACHE = `point-v1m-app-shell-${CACHE_VERSION}`;
const STATIC_CACHE = `point-v1m-static-${CACHE_VERSION}`;
const TILE_CACHE = `point-v1m-map-tiles-${CACHE_VERSION}`;

const APP_SHELL = [
  "./",
  "./index.html",
  "./README.md",
  "./manifest.webmanifest",
  "./sw.js",
  "./jszip.min.js",
  "./maplibre-gl.js",
  "./maplibre-gl.css",
  "./WMPcompass.png",
  "./fal_logo.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/maskable-512.png"
];

const ALL_POINT_CACHE_PREFIXES = [
  "point-v1m-app-shell-",
  "point-v1m-static-",
  "point-v1m-map-tiles-",
  "point-v1l-",
  "point-v1k-",
  "point-v1j-",
  "point-v1i-",
  "point-v1h-",
  "point-v1g-",
  "point-v1f-",
  "point-"
];

const MAX_TILE_CACHE_ENTRIES = 1200;
const TILE_CACHE_TRIM_INTERVAL = 50;
let tileCacheWriteCount = 0;

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(APP_CACHE)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.map(key => {
          const isPointCache = ALL_POINT_CACHE_PREFIXES.some(prefix => key.startsWith(prefix));
          const isCurrent = [APP_CACHE, STATIC_CACHE, TILE_CACHE].includes(key);
          if (isPointCache && !isCurrent) {
            return caches.delete(key);
          }
          return Promise.resolve(false);
        })
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  if (isOpenTopoMapTile(url) || isEsriSatelliteTile(url)) {
    event.respondWith(cacheFirstStaleWhileRevalidateTile(request));
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(networkFirstNavigation(request));
    return;
  }

  if (url.origin === self.location.origin) {
    event.respondWith(cacheFirstStatic(request));
    return;
  }
});

function isOpenTopoMapTile(url) {
  return (
    ["a.tile.opentopomap.org", "b.tile.opentopomap.org", "c.tile.opentopomap.org"].includes(url.hostname) &&
    /^\/\d+\/\d+\/\d+\.png$/.test(url.pathname)
  );
}

function isEsriSatelliteTile(url) {
  return (
    url.hostname === "server.arcgisonline.com" &&
    url.pathname.includes("/ArcGIS/rest/services/World_Imagery/MapServer/tile/")
  );
}

async function networkFirstNavigation(request) {
  try {
    const fresh = await fetch(request);
    const cache = await caches.open(APP_CACHE);
    cache.put("./index.html", fresh.clone());
    return fresh;
  } catch (err) {
    const cached = await caches.match("./index.html");
    if (cached) return cached;
    return new Response("Point is offline and the app shell is not cached.", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8" }
    });
  }
}

async function cacheFirstStatic(request) {
  const cached = await caches.match(request);
  if (cached) return cached;

  try {
    const fresh = await fetch(request);
    if (fresh && fresh.ok) {
      const cache = await caches.open(STATIC_CACHE);
      cache.put(request, fresh.clone());
    }
    return fresh;
  } catch (err) {
    return new Response("Offline asset unavailable.", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8" }
    });
  }
}

async function cacheFirstStaleWhileRevalidateTile(request) {
  const cache = await caches.open(TILE_CACHE);
  const cached = await cache.match(request, { ignoreVary: true });

  const networkUpdate = fetch(request)
    .then(response => {
      if (isCacheableTileResponse(response)) {
        cache.put(request, response.clone());
        tileCacheWriteCount += 1;
        if (tileCacheWriteCount % TILE_CACHE_TRIM_INTERVAL === 0) {
          trimCache(TILE_CACHE, MAX_TILE_CACHE_ENTRIES);
        }
      }
      return response;
    })
    .catch(() => null);

  if (cached) {
    eventlessWaitUntil(networkUpdate);
    return cached;
  }

  const fresh = await networkUpdate;
  if (fresh) return fresh;

  return new Response("", {
    status: 504,
    statusText: "Map tile unavailable offline"
  });
}

function isCacheableTileResponse(response) {
  if (!response) return false;
  if (response.type === "opaque") return true;
  return response.ok;
}

function eventlessWaitUntil(promise) {
  promise.catch(() => {});
}

async function trimCache(cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length <= maxEntries) return;

  const deleteCount = keys.length - maxEntries;
  await Promise.all(keys.slice(0, deleteCount).map(key => cache.delete(key)));
}
