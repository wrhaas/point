# Point V1ab PWA

Point is an open archaeology, siteless survey progressive web application designed for archaeological field survey, recording, and spatial data collection.

## Core Capabilities

- **Offline-First PWA:** Application shell and map tiles (OpenTopoMap and Esri Satellite) persist locally using Cache-First with Stale-While-Revalidate caching strategies.
- **Survey Data Entry:** Symmetrical artifact and feature classification grid with GNSS accuracy gating, ellipsoid height capture, and vibration feedback.
- **Relocation Engine:** Dynamic compass navigation with True North and NOAA WMM Magnetic North calculations.
- **Map & Spatial Data Layers:** MapLibre GL map view with survey tracks overlay and custom vector layer support (`+/- data`) for GeoJSON (supporting Named CRS URNs such as `urn:ogc:def:crs:OGC:1.3:CRS84`) and Shapefiles (with ESRI WKT `.prj` sidecars or WGS84 UTM inverse projections).
- **Companion Background Tracking:** Integration with Android Google GNSS Logger logs, speed-filtered at 5 m/s.
- **Photo Attachments:** Local photo storage via IndexedDB with canvas compression, fullscreen lightbox viewer with swipe and zoom (50% to 400%), and native sharing.
- **Bilingual Interface:** In-memory toggle between English and Español across screens, modals, placeholders, and dynamic status readouts.
- **Data Export:** Master ZIP export bundle containing `records.csv`, `photos.csv`, `tracking.csv`, `records.geojson`, `tracking.geojson`, `projectMetadata.txt`, attached photos, and `.point` project package.

## Field Use

- Export data regularly.
- Offline maps include previously viewed tiles retained by the browser cache (up to 1,200 tiles per map provider).
- Test language switching, spatial layer import, and GPS tracking on the target device before deploying in the field.
- More information about Point can be found at https://github.com/wrhaas/point.
