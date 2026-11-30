/*
  Point V1n Service Worker
  Offline-first app shell + targeted field-map tile caching.

  Strategy summary:
  - App shell/local assets: Cache First
  - Navigation requests: Network First with cached index.html fallback
  - OpenTopoMap tiles: Cache First + Stale-While-Revalidate background refresh
  - Esri World Imagery tiles: Cache First + Stale-While-Revalidate background refresh

  Field-map behavior:
  Previously viewed OpenTopoMap and Esri Satellite tiles remain available offline.
  Tiles for areas never viewed while online will not be available offline unless pre-cached separately.
*/

const APP_CACHE = "point-v1n-app-shell-v1";
const TILE_CACHE = "point-v1n-map-tiles-v1";
const RUNTIME_CACHE = "point-v1n-runtime-v1";

/*
  V1n app-shell assets.

  IMPORTANT:
  If your downloaded MapLibre v5+ / v6+ distribution includes additional .mjs chunks,
  worker files, WASM files, or other dist assets, add them here using the same paths
  used by mapLibre/maplibre-gl.mjs. Do not rename internal MapLibre chunks unless
  imports are rewritten accordingly.
*/
const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./jszip.min.js",
  "./WMPcompass.png",
  "./fal_logo.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/maskable-512.png",
  "./mapLibre/maplibre-gl.mjs",
  "./mapLibre/maplibre-gl.css"
];

const MAX_TILE_ENTRIES = 1800;
const MAX_RUNTIME_ENTRIES = 120;

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(APP_CACHE);

    /*
      Cache files individually so one missing optional asset does not abort the
      entire service worker installation. Missing files are logged for debugging.
    */
    await Promise.all(APP_SHELL.map(async url => {
      try {
        const response = await fetch(url, { cache: "reload" });
        if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
        await cache.put(url, response);
      } catch (err) {
        console.warn("[Point SW] App-shell asset not cached:", url, err);
      }
    }));

    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keep = new Set([APP_CACHE, TILE_CACHE, RUNTIME_CACHE]);
    const names = await caches.keys();
    await Promise.all(names.map(name => keep.has(name) ? undefined : caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("message", event => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", event => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  if (isTargetMapTile(url)) {
    event.respondWith(cacheFirstStaleWhileRevalidate(request, TILE_CACHE, MAX_TILE_ENTRIES));
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(networkFirstNavigation(request));
    return;
  }

  if (url.origin === self.location.origin) {
    event.respondWith(cacheFirst(request, APP_CACHE));
    return;
  }

  event.respondWith(staleWhileRevalidate(request, RUNTIME_CACHE, MAX_RUNTIME_ENTRIES));
});

function isTargetMapTile(url) {
  const host = url.hostname.toLowerCase();
  const path = url.pathname;

  /* OpenTopoMap raster tiles used by Point V1n hiking style */
  const isOpenTopo = (
    host === "a.tile.opentopomap.org" ||
    host === "b.tile.opentopomap.org" ||
    host === "c.tile.opentopomap.org" ||
    host === "tile.opentopomap.org"
  ) && /^\/\d+\/\d+\/\d+\.png$/i.test(path);

  /* Esri World Imagery raster tiles used by Point V1n satellite style */
  const isEsriWorldImagery = (
    host === "server.arcgisonline.com" &&
    /\/ArcGIS\/rest\/services\/World_Imagery\/MapServer\/tile\/\d+\/\d+\/\d+\/?$/i.test(path)
  );

  return isOpenTopo || isEsriWorldImagery;
}

async function cacheFirst(request, cacheName) {
  const cached = await caches.match(request);
  if (cached) return cached;

  try {
    const response = await fetch(request);
    if (response && response.ok) {
      const cache = await caches.open(cacheName);
      await cache.put(request, response.clone());
    }
    return response;
  } catch (err) {
    const fallback = await caches.match("./index.html");
    if (request.destination === "document" && fallback) return fallback;
    throw err;
  }
}

async function networkFirstNavigation(request) {
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      const cache = await caches.open(APP_CACHE);
      await cache.put("./index.html", response.clone());
    }
    return response;
  } catch (err) {
    return (await caches.match("./index.html")) || (await caches.match("./"));
  }
}

async function staleWhileRevalidate(request, cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);

  const networkPromise = fetch(request).then(async response => {
    if (isCacheableResponse(response)) {
      await cache.put(request, response.clone());
      trimCache(cacheName, maxEntries);
    }
    return response;
  }).catch(() => undefined);

  return cached || networkPromise || fetch(request);
}

async function cacheFirstStaleWhileRevalidate(request, cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);

  /*
    If the tile has been viewed before, return it immediately for field speed
    and offline reliability. When online, refresh the tile in the background.
  */
  if (cached) {
    eventlessBackgroundRefresh(request, cacheName, maxEntries);
    return cached;
  }

  /*
    If the tile has not been cached, try the network. If the device is offline,
    this will fail, which tells MapLibre that the specific tile is unavailable.
  */
  const response = await fetch(request, {
    mode: "cors",
    credentials: "omit",
    cache: "no-store"
  });

  if (isCacheableResponse(response)) {
    await cache.put(request, response.clone());
    trimCache(cacheName, maxEntries);
  }

  return response;
}

function eventlessBackgroundRefresh(request, cacheName, maxEntries) {
  fetch(request, {
    mode: "cors",
    credentials: "omit",
    cache: "no-store"
  }).then(async response => {
    if (!isCacheableResponse(response)) return;
    const cache = await caches.open(cacheName);
    await cache.put(request, response.clone());
    await trimCache(cacheName, maxEntries);
  }).catch(() => {
    /* Offline or blocked: keep previously cached tile. */
  });
}

function isCacheableResponse(response) {
  if (!response) return false;

  /*
    Cross-origin tile servers usually return CORS-enabled responses for browser
    map rendering. If a response is opaque, it may still be usable, but opaque
    responses can hide errors. Cache status 0 only for no-cors/opaque fallback.
  */
  return response.ok || response.status === 0;
}

async function trimCache(cacheName, maxEntries) {
  if (!maxEntries || maxEntries < 1) return;

  const cache = await caches.open(cacheName);
  const keys = await cache.keys();

  if (keys.length <= maxEntries) return;

  const deleteCount = keys.length - maxEntries;
  await Promise.all(keys.slice(0, deleteCount).map(key => cache.delete(key)));
}
