# Point V1s

**Open archaeology siteless survey — Forager Archaeology Lab**  
https://www.foragerarchaeology.org

Point is a mobile-oriented progressive web application (PWA) for recording archaeological observations, attaching photographs and notes, logging survey tracks, reviewing project maps, and relocating recorded observations.

This README describes the V1s `index.html` generated in this conversation. It documents code behavior, not completed browser or field acceptance testing. Service-worker behavior depends on the separately deployed `sw.js`.

## 1. Deployment

Serve the application over **HTTPS**, or use `localhost` for development. Opening `index.html` directly as a local file is not a supported deployment method for service workers and browser location access.

Expected directory structure:

```text
point/
├── index.html
├── sw.js
├── manifest.webmanifest
├── jszip.min.js
├── WMPcompass.png
├── fal_logo.png
├── icons/
│   ├── icon-192.png
│   ├── icon-512.png
│   └── maskable-512.png
└── mapLibre/
    ├── maplibre-gl.mjs
    └── maplibre-gl.css
```

Include any additional files required by your chosen MapLibre distribution. Use a working JSZip browser build and MapLibre GL JS distribution; these dependencies are not embedded in `index.html`.

The page registers `./sw.js`, links `manifest.webmanifest`, and loads MapLibre through a dynamic ES-module import. The manifest should reference the three icons in the `icons/` directory, with `maskable-512.png` declared for maskable use.

### Installation and permissions

1. Open the deployed application while online.
2. Allow precise location access when prompted.
3. Grant motion/orientation permission if requested when entering survey or relocation.
4. Install through the browser's install or Add to Home Screen action, where supported.
5. Load required application assets and inspect maps before field deployment.
6. Test a reload without connectivity before relying on offline operation.

Installation does not grant native background-location capabilities.

## 2. V1s changes

- Survey record buttons request a 45-millisecond vibration when pressed. Unsupported or restricted browsers silently omit vibration.
- Active tracking displays a reminder to keep Point visible and the screen unlocked.
- Map track points use an orange circle with a **4 CSS-pixel radius**, no explicit outline, and 0.95 opacity. This is approximately an 8-pixel diameter, not a 4-pixel diameter.
- Home-button and bottom-navigation exits show a three-second field reminder before navigation:

> Turn on airplane mode to maximize battery life. To ensure proper tracking, keep Point visible on your device and screen unlocked

See Known limitations for the swipe-navigation exception and exact active-tracking label.

## 3. Starting a survey

On Home, select or create a project and username. Home provides a two-by-two button grid:

| | |
|---|---|
| survey | delete project |
| export data | import project |

The standard instructions are:

> Select a project and username to start your survey. Be sure to export your survey data regularly to avoid data loss.

The reserved `miscellaneous` project supports observations but disables survey-track recording. It cannot be deleted through the project-deletion control.

## 4. Navigation

The bottom navigation sequence is:

```text
home <-> survey <-> records <-> map <-> relocate <-> settings
```

Horizontal swipes also navigate these pages. Map interactions and active dialogs are excluded from global swipe navigation. Record Detail is a separate view: its Back button returns to Records, and a rightward swipe also returns to Records.

Non-home pages display the active project and username on separate subtitle lines.

## 5. Recording observations

The Survey page provides these record types:

- lithic
- ceramic
- faunal
- metal
- groundstone
- tar (stored as `TAR`)
- feature
- other

Pressing a record button requests vibration feedback, then checks location eligibility. **Vibration confirms a button press, not successful record storage.** Check the save message or Records list to confirm an observation was saved.

### Location checks

- A browser geolocation fix must be available.
- Fixes older than 10 seconds are rejected for new observations.
- Simulated demo positions cannot be saved as observations.
- Reported horizontal accuracy worse than 5 meters triggers confirmation before saving.
- A missing accuracy value does not trigger the low-accuracy confirmation in this implementation.

The Survey location panel displays either UTM coordinates or latitude/longitude, the horizontal-accuracy value, and elevation labeled as ellipsoid height. Browser altitude availability and quality vary. Ellipsoid height is not equivalent to elevation above mean sea level.

### Observation fields

Records include:

```text
record.id
project
username
type
latitude
longitude
UTM.zone
UTM.east
UTM.north
ellipsoidHt
error.m
positionSource
date.time
date.time.local
notes
```

`date.time` is UTC ISO 8601. `date.time.local` stores local time with its UTC offset. Record identifiers are generated from UTC date/time with millisecond resolution and local collision checking. New record times represent the button-press time; location comes from the available fix.

## 6. Survey tracking and power

Tracking starts **off**. For a named project other than `miscellaneous`, press the tracking control to toggle recording.

While active, Point:

- Attempts to save a track point every five seconds when a sufficiently fresh location is available.
- Requests a screen wake lock where supported.
- Displays `tracking` with the advisory `Keep Point visible and screen unlocked.` beneath it.

**Keep Point in the foreground and the screen unlocked.** The PWA cannot guarantee tracking when the phone is locked, the application is hidden, or the browser suspends execution. A service worker does not provide background GNSS access. Five seconds is a requested logging interval, not a guaranteed sampling rate.

The wake lock can be rejected or released by the browser or operating system. Point attempts to reacquire it when the page becomes visible again while tracking is active.

Airplane mode disables live map and NOAA requests unless connectivity is separately restored. Preload maps and obtain a location/declination while online before enabling it. Confirm GNSS behavior on the actual device; airplane-mode behavior is device-dependent.

## 7. Records, notes, photos, and deletion

Records lists observations for the active project and supports text, type, and local-date filters. Open a record to view details, save notes, attach photos, or relocate it.

Photographs are stored separately from records, normally in IndexedDB. The application attempts to compress larger images to a maximum dimension of 1,600 pixels using JPEG quality 0.85; it keeps the original if compression is unnecessary or not smaller. A full-screen viewer supports previous/next controls and horizontal swipes.

### Deletion

- **Delete Record:** asks for confirmation, then removes the record and attempts to delete its associated photographs.
- **Delete Project:** asks for confirmation, then removes project records, associated photographs, tracks, metadata, and the project-list entry.

Deletion is irreversible within the application. Export a backup first. Operations span multiple storage systems and are not a single atomic transaction.

## 8. Maps

Point uses MapLibre GL JS with two raster basemaps:

- OpenTopoMap
- Esri World Imagery

The map initially fits active-project records. A single record is centered at a fixed zoom. If no records exist, the map falls back to the available device location or Poverty Point, Louisiana.

Map controls include:

- Basemap switching
- `Tracks Off` / `Tracks On` (default off)
- Center on the current user location

Survey tracks appear as orange points filtered by active project. Observation markers use type-specific symbols and provide a View Record action.

### Offline maps

`index.html` does not itself cache tiles. Offline tile availability depends on the installed service worker, successful network responses, provider access rules, browser storage, and prior viewing of the relevant tiles at the required zoom levels.

The separately generated `sw.js` is intended to cache OpenTopoMap and Esri tiles, serve cached tiles immediately, and refresh older tiles in the background. Its tile caches are bounded and may also be evicted by the browser. Previously viewing a region does not guarantee complete offline coverage at every zoom.

Respect map-provider terms, attribution requirements, and caching restrictions. This application does not provide a bulk offline-region downloader.

## 9. Relocation and compass

Choose Relocate from an observation to set it as the target. Without a selected observation, the default target is Poverty Point.

The page displays target identity, type, notes, target/current horizontal accuracy, distance, geographic bearing, a target pointer, and TN/MN labels. It also shows the first acquired application position and its horizontal-accuracy estimate.

Point requests magnetic declination from NOAA after the first location fix. If the request fails, it attempts to use a previously stored value; otherwise it displays `NA` and an error message. The source and local calculation date appear below the value.

**Use relocation as an approximate aid, not a precision navigation instrument.** See compass and declination limitations below. Keep independent navigation available for field safety.

## 10. Settings

Settings supports:

- UTM or latitude/longitude display
- Meters or feet for supported display values

Stored coordinates and exported spatial measurements remain in their underlying geographic/meter-based fields. The Survey UTM feet display has a known labeling problem described below.

## 11. Export and import

Export Data creates:

```text
<project>_export.zip
├── records.csv
├── photos.csv
├── tracking.csv
├── projectMetadata.txt
├── <project>.point
└── photos/
```

The `.point` file is itself a ZIP archive containing `project.json` and available photographs. It carries records, track points, photo metadata, and project metadata for native reimport.

- `records.csv` includes UTC and local timestamps.
- `photos.csv` links photo filenames to record identifiers.
- `tracking.csv` includes UTC timestamps and positional fields.
- `projectMetadata.txt` includes project name, a locally generated device identifier, a user-agent-derived device description, and project creation time.

Import supports a native `.point` archive, a master export ZIP containing a `.point` archive, and compatible JSON manifests. Records merge by `record.id`; tracks merge by project plus UTC timestamp. This is deduplication, not conflict resolution: incoming records with existing IDs do not overwrite those records.

Import does not automatically make every imported username selectable. Partial import is possible if storage or processing fails.

**Back up regularly:** download exports, copy them off the field device, inspect archive contents, and test restoration on a separate test installation.

## 12. Storage and privacy

Records, project/user lists, settings, tracks, metadata, and cached declination use `localStorage` keys under `point.*.v4`. Photos normally use IndexedDB database `PointDB_v1`, version 2, with a localStorage fallback.

Data is stored per browser profile and origin. Changing domain, protocol, port, browser, or profile can expose a different storage area. Clearing site data, browser eviction, private browsing, uninstall behavior, storage failures, or device loss can remove data.

The app does not implement automatic server synchronization. While online, map providers receive tile requests and NOAA receives coordinates used for declination lookup. Exported coordinates, usernames, and metadata may be sensitive, especially for archaeological sites; distribute archives accordingly.

## 13. Known limitations and outstanding verification

The previous all-pass QC summary should not be treated as proof of complete conformance or regression testing. Source inspection identifies these qualifications:

1. **Home swipe bypasses the reminder.** The reminder is wired into the Home Survey button and bottom-navigation handlers. `navigateRelativePage()` calls `showPage()` directly, so a swipe from Home to Survey does not show it.
2. **Active label differs from the request.** The generated button says `tracking`, not the requested `tracking on`. The advisory beneath it is present.
3. **Reminder changes Settings access.** Leaving Home for Settings now calls identity validation, potentially requiring a project and username before opening Settings.
4. **Dot-size interpretation:** the implementation uses a 4-pixel radius. A 4-pixel-diameter requirement would need a 2-pixel radius.
5. **Hardware vibration is conditional.** Feature detection and exception handling prevent an unsupported vibration API from breaking recording, but cannot make unsupported devices vibrate.
6. **Compass reference alignment needs correction/testing.** The generated pointer calculation subtracts `magneticHeading` directly from a true geographic bearing. Declination is used to offset the MN marker, but not to consistently convert the heading to true north. Sensor north references also vary. Do not assume TN/MN labels or target direction are correctly aligned on all devices.
7. **Declination cache lacks location validation.** A cached value is not stored with geographic coordinates or rejected for age/distance. It may belong to a different field location. Live NOAA access requires connectivity and successful API/CORS authorization.
8. **UTM feet-label issue:** Survey UTM easting/northing values are rounded directly from meter values but suffixed with the selected unit label. Selecting feet therefore mislabels those coordinate numbers. Use meters for Survey UTM display until corrected.
9. **Photo upgrade risk:** the IndexedDB upgrade handler deletes an existing photo store before creating the version-2 store. Upgrade from an older database can destroy photos in that store. Export before upgrading.
10. **Photo fallback and file-format caveats:** detail retrieval in fallback-only mode does not reconstruct every stored data URL consistently. Compression can produce JPEG bytes while retaining the original filename extension. Verify exported and reopened photos.
11. **Storage errors are not handled consistently.** Some operations may report success despite a failed write or photo deletion. Export/import/deletion are not transactional across localStorage and IndexedDB.
12. **No automatic track-gap annotation.** Missed background intervals are not reconstructed or explicitly flagged in the interface.
13. **Demo tracking caveat:** `?demo` enables simulated positions and heading. Simulated observations are blocked, but the track logger does not exclude simulated positions. Use a disposable test project and inspect `positionSource`.
14. **Dependency and deployment testing remains necessary.** Parsing, runtime operation, offline installation, browser compatibility, and non-regression have not been established by this README.

## 14. Service-worker update considerations

The previously generated worker uses `point-app-v1r` as its app-cache name. Update the app-shell cache version when deploying V1s or later asset changes. Keep existing tile-cache names if retaining cached field maps is desired.

That worker updates cached HTML in the background, so the first load after deployment may show an older page. Verify the visible version badge after updating. Coordinate HTML and dependency updates, and test worker activation without clearing valuable field data or tile caches.

## 15. Pre-field acceptance checklist

- [ ] Export all existing projects before upgrading.
- [ ] Confirm V1s loads after service-worker activation and reload.
- [ ] Confirm dependencies, logos, manifest, and icons load from the deployed paths.
- [ ] Verify precise GNSS acquisition under open sky.
- [ ] Save each observation type and confirm it appears in Records.
- [ ] Verify low-accuracy confirmation and stale-fix rejection.
- [ ] Test vibration on each supported device; do not use it as a save confirmation.
- [ ] Test tracking off/on, advisory visibility, wake lock, and five-second logging.
- [ ] Confirm and document tracking behavior after locking and resuming the phone.
- [ ] Test Home navigation by both buttons and swipes, including known reminder differences.
- [ ] Check both basemaps and track-layer toggling after basemap changes.
- [ ] Test previously viewed map areas and app reload with connectivity disabled.
- [ ] Save notes and photos; restart and verify persistence.
- [ ] Inspect UTC/local timestamps and coordinate units in exports.
- [ ] Restore an export into a separate test installation and verify photos and tracks.
- [ ] Test deletion only with disposable records/projects.
- [ ] Validate compass behavior against an independent reference before using relocation.
- [ ] Carry independent navigation and maintain off-device backups.

## Credits

Point: Forager Archaeology Lab — https://www.foragerarchaeology.org

Dependencies and data services include MapLibre GL JS, JSZip, OpenTopoMap/OpenStreetMap contributors and SRTM, Esri World Imagery and its credited contributors, and NOAA geomagnetic services. Retain applicable licenses and map attribution. This README does not establish a license for the Point application source.
