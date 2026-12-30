# Point V1xEn

**Open archaeology siteless survey** — Forager Archaeology Lab ([www.foragerarchaeology.org](https://www.foragerarchaeology.org))

Point is an offline-capable Progressive Web App (PWA) for archaeological field survey. It records artifact and feature locations with photos and notes, logs survey tracks, maps results, and guides users back to recorded points.

## Features

- **Projects and users:** select or create a project and username on the Home tab. Export, import, and delete projects from Home.
- **Survey:** one-tap logging of lithic, ceramic, faunal, metal, glass, groundstone, TAR, feature, and other finds. Each record stores position (UTM or latitude/longitude), horizontal error, ellipsoid height, UTC and local timestamps, notes, and photos. Positions with error above 5 m trigger a low-accuracy warning.
- **Tracking:** Point logs a track point every 5 seconds while tracking is on and Point is visible with the screen unlocked. Tracking stops automatically if speed exceeds 5 m/s (error-adjusted).
- **Background tracking (Android):** Google GNSSlogger can record positions while Point is inactive. See below.
- **Records:** list, review, edit notes, add photos, and delete records.
- **Map:** MapLibre GL map with OpenTopoMap and Esri World Imagery basemaps, record markers that match the Survey button icons, optional survey-track overlay, and a live position marker.
- **Relocate:** compass and distance guidance to a saved record, showing true north and magnetic north (NOAA declination, cached for offline use).
- **Offline use:** the service worker caches the app and any map tiles already viewed (cache-first with background refresh, up to 1,200 tiles per basemap).

## Background tracking

1. On **Settings**, tap **background tracking**. Point opens Google GNSSlogger (install it from Google Play if prompted).
2. In GNSSlogger, enable only "GNSS Location" on the Home tab, then tap **Start Log** on the Log tab and return to Point.
3. At the end of the session, stop logging in GNSSlogger and tap **background tracking** again.
4. Tap **update tracks**, then select the `gnss_log_` file with the appropriate date. Point fills time gaps in its track with the logged positions (excluding fixes implying speed above 5 m/s) and reports how many gaps were filled.

The **background tracking** button blinks red when inactive and is green when active. **background tracking info** shows these steps in the app.

## Data and export

Data are stored on the device: records and tracks in `localStorage`, photos in IndexedDB (`PointDB_v1`). **Export data** creates `<project>_export.zip` containing `records.csv`, `photos.csv`, `tracking.csv`, `projectMetadata.txt`, the original photos, and a native `.point` bundle that can be re-imported. Export regularly.

## Deployment

Serve over HTTPS (required for geolocation and service workers) with this structure:

```text
point/
├── index.html
├── sw.js
├── manifest.webmanifest
├── jszip.min.js
├── WMPcompass.png
├── fal_logo.png
├── mapLibre/
│   ├── maplibre-gl.mjs
│   └── maplibre-gl.css
└── icons/
    ├── icon-192.png
    ├── icon-512.png
    └── maskable-512.png
```

On first launch outside an installed app, Point shows install guidance for Firefox, Chrome, and iPhone Safari.
