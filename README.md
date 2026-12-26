# Point V1w

**Open archaeology siteless survey**  
Forager Archaeology Lab  
[www.foragerarchaeology.org](https://www.foragerarchaeology.org)

Point is an offline-capable Progressive Web Application (PWA) designed for archaeological field surveys, artifact and feature mapping, high-density GPS track recording, photographic documentation, and navigation/relocation.

---

## What's New in V1w

1. **Settings Page Layout Updates**:
   - Removed the Active Project and Active Username redundant display fields from the Settings card; active project and user identity remain prominently visible in the global subheader.
   - Removed the tracker selection dropdown and associated mode-switching buttons.

2. **Background Tracking & Companion GNSSlogger Integration**:
   - **Start/Stop Background Tracking**: Added a dedicated `start|stop background tracking` toggle button on the Settings screen (defaulting to off).
   - **Launch Modal**: Tapping the button presents a clear instructional dialog:
     > *"Google GNSSlogger will now open. Start or Stop logging as needed. Be sure that GNSS location is enabled and all other location variables are disabled in the GNSSlogger settings."*
     Point then launches the Google GNSSlogger app (`com.google.android.apps.location.gps.gnsslogger`) via Android system intent.
   - **Status Indicator**: Dynamic indicator on the Settings screen displays whether background tracking is currently active or inactive.
   - **Update Tracks with Speed Filtering**: Tapping `update tracks` verifies background tracking status. If active, it presents the required warning: *"Stop background tracking to update tracks."* If inactive, it opens the file picker to import the GNSSlogger `.txt` log file, filters out any track point where movement speed exceeds 5.0 m/s (accounting for position accuracy/error), fills time gaps (> 15 seconds) in Point's local track at 5-second intervals, and presents a summary modal reporting the exact number of time gaps filled.

3. **Automatic Survey Speed Capping**:
   - Point's internal GPS tracker automatically halts tracking if movement speed exceeds 5.0 m/s (calculated between successive positions and accounting for positional error).

4. **Offline Map Caching**:
   - Service worker `sw.js` (cache `point-app-v1w`) applies a **Cache-First / Stale-While-Revalidate** strategy for OpenTopoMap and Esri Satellite raster tiles, retaining up to 1,200 tiles per provider offline.

5. **Web App Manifest**:
   - Configured with `icon-192.png`, `icon-512.png`, and `maskable-512.png`, aligned with local PWA installation checks on app startup.

---

## Deployment Directory Structure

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

## Data Schema & Storage Architecture

- **Observations (`point.records.v4`)**: Array of record objects containing `record.id`, `project`, `username`, `type`, `latitude`, `longitude`, `UTM.zone`, `UTM.east`, `UTM.north`, `ellipsoidHt`, `error.m`, `positionSource`, `date.time`, `date.time.local`, `notes`.
- **Survey Tracks (`point.track.v4`)**: Unified time-series array containing `project`, `username`, `time.utc`, `latitude`, `longitude`, `ellipsoidHt`, `error.m`, `positionSource`.
- **Photos (IndexedDB `PointDB_v1` v2 `photos`)**: Blobs indexed by `recordId` and `photoId`.
- **Tracking Periods (`point.tracking_windows.v4`)**: Start and end timestamps of active tracking sessions used to validate gap-filling boundaries.
