# Point V1z

Point is an open archaeology, siteless survey progressive web application (PWA) developed for efficient, high-precision field data collection and spatial analysis. Point is brought to you by the [Forager Archaeology Lab](https://www.foragerarchaeology.org/) at the [University of Wyoming Department of Anthropology](https://www.uwyo.edu/anthropology/).

## Essential Capabilities & Architecture

* **Siteless Survey & Artifact Recording:** Symmetrical 2-column classification grid (lithic, ceramic, faunal, metal, glass, groundstone, TAR/PTA [piedra térmicamente alterada], feature, other) with haptic feedback (45ms pulse) and horizontal accuracy gating (5m modal check, 10s freshness threshold).
* **English / Español:** Select the interface language in Settings. Navigation, survey categories, checklist, record labels, background-tracking instructions, About text, and installation guidance use shared translation keys. Stored category codes, project content, CSV columns, and map caches remain language-independent. TAR is displayed as PTA in Spanish.
* **Photo Viewer & Sharing:** Lightbox viewer with touch swipe, zoom in/out/reset scaling (50% to 400%), and photo sharing via Web Share API with direct download fallback.
* **Map & Spatial Data Layers:**
  * MapLibre GL engine with dual raster switching (OpenTopoMap / Esri Satellite) and survey track point visualization.
  * Top-left records counter pill.
  * Custom Map Data (`+/- data` button) supporting WGS84 GeoJSON and WGS84 UTM files with automatic inverse projection to lat/long coordinates. Vector lines/polygons render as thin (2px) bright green lines (#39d98a); point data renders as 4px bright green dots as the lowest vector layer.
* **Relocation Tool:** True North (TN) and Magnetic North (MN) rings dynamically offset by NOAA World Magnetic Model (WMM) live calculations with local offline caching.
* **Background Tracking (Android Companion):**
  * Settings integration with Google GNSSlogger.
  * Direct file browser on `update tracks` to ingest `gnss_log_` files, downsample to 5-second intervals, filter error-adjusted speeds >5.0 m/s, and fill tracking gaps.
  * Active tracking check before enabling background tracking to avoid accidental logging.
* **Spatially Explicit Data Export:** Master ZIP bundle containing `records.csv`, `photos.csv`, `tracking.csv`, `records.geojson` (WGS84 point feature collection), `tracking.geojson` (WGS84 line feature collection split at gaps >10m or >10min), `projectMetadata.txt`, raw photo files, and native `.point` bundle.
* **Offline Caching:** Service worker (`sw.js`) with Cache-First / Stale-While-Revalidate tile caching for OpenTopoMap and Esri Satellite (1,200 tile quota per provider).

## Field use

Export data regularly. Offline maps include only previously viewed tiles still retained by the browser; cache eviction and the 1,200-tile/provider limit can remove tiles. Installation and sharing depend on browser support. Close all Point windows after deployment, then reopen to activate the waiting service worker. Test language switching, recording/export, and offline maps on the target device before field use.

## Deployment File Structure

Serve over HTTPS (or localhost) with the following structure:

```text
index.html
sw.js
manifest.webmanifest
jszip.min.js
WMPcompass.png
fal_logo.png
UWabbreviated_V_Anthropology_gold.png
mapLibre/
  maplibre-gl.mjs
  maplibre-gl.css
icons/
  icon-192.png
  icon-512.png
  maskable-512.png
```
