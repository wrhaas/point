# Point V1aa PWA

Point is an open archaeology, siteless survey progressive web application designed for archaeological field survey, recording, and spatial data collection.

## Application Structure & Capabilities

- **Offline-First PWA:** Application shell and map tiles (OpenTopoMap and Esri Satellite) persist locally using Cache-First with Stale-While-Revalidate caching strategies.
- **Survey Data Entry:** Symmetrical artifact and feature classification grid with GNSS accuracy gating, ellipsoid height capture, and vibration feedback.
- **Relocation Engine:** Dynamic compass navigation with True North and NOAA WMM Magnetic North calculations.
- **Map & Spatial Data Layers:** MapLibre GL map view with survey tracks overlay and custom vector layer support (`+/- data`) for GeoJSON and WGS84 UTM inverse projections.
- **Companion Background Tracking:** Integration with Android Google GNSS Logger logs, speed-filtered at 5 m/s.
- **Photo Attachments:** Local photo storage via IndexedDB with canvas compression, fullscreen lightbox viewer with swipe and zoom (50% to 400%), and native sharing.
- **Bilingual Interface:** In-memory toggle between English and Español across screens, modals, placeholders, and dynamic status readouts.
- **Data Export:** Master ZIP export bundle containing `records.csv`, `photos.csv`, `tracking.csv`, `records.geojson`, `tracking.geojson`, `projectMetadata.txt`, attached photos, and `.point` project package.

## Field Verification Checklist

- Ensure location permissions are enabled.
- Verify map caching while online before heading into remote field environments.
- Export project survey data regularly to prevent local browser storage loss.
