# Point V1ac PWA

Point (Punta in Spanish) supports archaeological survey records, photos, GNSS tracking, relocation and project export.

## Deployment
Serve over HTTPS or localhost. Keep index.html, sw.js, manifest.webmanifest, CARI.png, fal_logo.png, UWabbreviated_V_Anthropology_gold.png, WMPcompass.png and jszip.min.js together. Preserve the mapLibre/ directory and icons/icon-192.png, icons/icon-512.png and icons/maskable-512.png. Existing dependencies and icons are required; they are not recreated here.

## Field use
- Select a project and username. Export and download regularly; browser data can be cleared or evicted.
- Tracks on the map follow the tracks visibility toggle across basemap changes.
- Zoom photos using the lightbox controls; drag with a finger or mouse to pan. At normal zoom, swipe to navigate photos.
- Local tracking does not stop based on computed speed. Existing speed rejection for imported gap-fill points remains.
- Background tracking uses Android Google GNSS Logger. Its button enables local tracking for eligible projects before opening the companion app. Start/stop logging manually in GNSS Logger and select the log through update tracks. Point cannot verify the logger's actual running state or read its files without permission. Miscellaneous-project restrictions remain.
- Map imports show the underlying validation/read error. GeoJSON and existing shapefile import support remain; this release does not expand supported projections or shapefile geometry coverage.

## Offline maps and installation
The app shell is cache-first. Viewed OpenTopoMap and Esri World Imagery tiles use cache-first delivery with background network revalidation (stale-while-revalidate). Persistent provider caches retain up to 1,200 tiles each, subject to browser quota/eviction. Only previously viewed, successfully cached tiles work offline. All required shell assets must be present for service-worker installation. Installation detection depends on browser support and standalone display state; related-app detection is not universal.

## Project metadata
Exports include the project name, mean record latitude/longitude (mean tracks if there are no records), approximate WGS84 UTM zone/hemisphere, contributing usernames, UTC creation/export timestamps, record/type counts and number of track points. Missing coordinates are NA. Approximate location is listed immediately after Project Name, followed by UTM zone and User(s).

Device identifier, make/model and operating system describe the exporting device. High-entropy browser Client Hints are used where allowed; user-agent values can be reduced or unavailable. Unavailable make/model is explicitly NA, not inferred from Android K. Exact marketing names and OS versions cannot be guaranteed by a web app.

More information: https://github.com/wrhaas/point
