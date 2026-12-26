# Point V1w

**Open archaeology siteless survey**  
Forager Archaeology Lab  
[www.foragerarchaeology.org](https://www.foragerarchaeology.org)

Point is an offline-capable Progressive Web Application (PWA) designed for archaeological field surveys, artifact and feature mapping, high-density GPS track recording, photographic documentation, and navigation/relocation.

---

## What's New in V1w

1. **Integrated Background Tracking with Google GNSS Logger (Android)**:
   - **Default Internal Tracking**: Point's built-in GNSS engine continues to record track points at 5-second intervals while the app is active and visible.
   - **Automated GNSS Logger Launch**: When tracking is enabled, Point attempts to launch Google GNSS Logger (`com.google.android.apps.location.gps.gnsslogger`) via an Android intent to provide continuous background tracking when the device screen is locked or Point is suspended.
   - **Inactive Fallback Alert**: If GNSS Logger fails to open or is not installed, a persistent dialog alerts the user:
     > *"Background tracking inactive. GNSSlogger may not be installed. Keep screen unlocked and Point active to ensure proper tracking."*
   - **Settings Status Indicator**: Settings display dynamic indicator pill (`Background tracking active` or `Background tracking inactive. GNSSlogger may not be installed`).
   - **Post-Survey Gap Filling ("update tracks")**: When tracking stops, Point prompts the user to select the exported Google GNSS Logger `.txt` log file. Point parses the `Fix` records, identifies time gaps (> 15 seconds) in Point's local track, downsamples external fixes to 5-second intervals, and seamlessly merges them into the survey track dataset under `positionSource = "Google GNSS Logger"`.
   - **Streamlined Settings**: Removed the manual tracker mode selection dropdown.

2. **Home Page Checklist Refinement**:
   - The final checklist bullet is updated to:
     > *"To **start survey**, select a project and username."*

3. **Service Worker & Offline Tile Caching**:
   - Upgraded `sw.js` cache name to `point-app-v1w`.
   - Implements **Cache-First with Stale-While-Revalidate** strategy specifically for OpenTopoMap (`tile.opentopomap.org`) and Esri World Imagery (`services.arcgisonline.com`) raster tiles to guarantee offline field map availability.
   - Automatically manages independent tile cache pools (capped at 1,200 tiles per provider) that persist across app updates.

4. **Web App Manifest Alignment**:
   - References `./icons/icon-192.png`, `./icons/icon-512.png`, and maskable `./icons/maskable-512.png`.
   - Includes self-referencing `related_applications` for modern browser local-install detection on initialization.

---

## Deployment Directory Structure

Deploy the following files to any HTTPS-enabled web server (or GitHub Pages / Netlify / Vercel):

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

---

## Recommended Google GNSS Logger Settings (Home Tab)

To minimize storage overhead and optimize battery during background logging:
- **Enable**: `GNSS Location` (and `Measurements` if raw pseudoranges are required for post-processing).
- **Disable**: `Fused Location`, `Network Location`, `NMEA`, `RINEX`, and `Sensors`.
- On the **Log** tab, tap **Start Log** when commencing survey and **Stop & Send** (or save to Downloads) when survey completes.

---

## Data Schema & Storage Architecture

- **Observations (`point.records.v4`)**: Array of record objects containing `record.id`, `project`, `username`, `type`, `latitude`, `longitude`, `UTM.zone`, `UTM.east`, `UTM.north`, `ellipsoidHt`, `error.m`, `positionSource`, `date.time`, `date.time.local`, `notes`.
- **Survey Tracks (`point.track.v4`)**: Unified time-series array containing `project`, `username`, `time.utc`, `latitude`, `longitude`, `ellipsoidHt`, `error.m`, `positionSource`.
- **Photos (IndexedDB `PointDB_v1` v2 `photos`)**: Blobs indexed by `recordId` and `photoId`.
- **Tracking Periods (`point.tracking_windows.v4`)**: Start and end timestamps of active tracking sessions used to validate gap-filling boundaries.
- **GNSS Logger Status (`point.gnss_logger_status.v4`)**: Metadata regarding external log processing.
