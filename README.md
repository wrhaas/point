# Point V1q

**Open archaeology siteless survey**  
Forager Archaeology Lab — https://www.foragerarchaeology.org

Point is a browser-based field survey application for recording archaeological observations, photographs, and location tracks; reviewing project records; viewing maps; and relocating observations.

This README describes the V1q `index.html` supplied in this conversation. Descriptions are based on source inspection, not completed browser or field testing. Earlier all-pass QC statements should not be treated as evidence of device validation.

## Important data-safety notice

Records are stored locally in the browser, not automatically uploaded or synchronized. Clearing site data, using private browsing, losing a device, changing browser profiles, or browser storage eviction can cause data loss. **Export regularly and verify backups before deleting records or projects.** Installing the app does not create a backup.

## Deployment files

Keep the following structure, using the actual library distributions and image assets:

```text
point/
├── index.html
├── README.md
├── manifest.webmanifest
├── sw.js
├── jszip.min.js
├── WMPcompass.png
├── fal_logo.png
├── icons/
│   ├── icon-192.png
│   ├── icon-512.png
│   └── maskable-512.png
└── mapLibre/
    ├── maplibre-gl.mjs
    ├── maplibre-gl.css
    └── [any additional dependencies required by the selected distribution]
```

The HTML registers `./sw.js`, links `manifest.webmanifest`, and loads MapLibre from `./mapLibre/maplibre-gl.mjs`. The service worker and manifest are separate deployment files, not embedded in `index.html`.

### Hosting and first launch

1. Serve the directory over **HTTPS**, or use localhost for development. Do not rely on opening `index.html` through a `file://` URL.
2. Open the application while connected and verify that its scripts, images, manifest, and service worker load successfully.
3. Allow location access. Permit orientation/compass access when the device requests it.
4. Select or create a project and username.
5. Test record creation, photograph attachment, export, and import before field use.
6. Where supported, install the application through the browser's installation controls.

Geolocation, orientation sensors, wake locks, installation, and storage behavior vary by browser and device. Accurate device time and timezone settings are required for meaningful timestamps.

## Changes in V1q

- Removed Home and Settings shortcut buttons from Survey; bottom navigation remains available.
- Standardized non-home subtitles as `project:<project> user:<username>`.
- Moved TN and MN text labels onto different radii inside the Relocate compass and removed their triangle markers.
- Added a parenthetical local date to the declination source display.
- Added local observation timestamps with UTC offsets, retaining UTC timestamps for export.
- Added a confirmed project-deletion workflow.
- Arranged Home actions in a 2×2 grid: Survey / Delete project, then Export data / Import project.

## Navigation

The bottom navigation order is:

```text
Home ↔ Survey ↔ Records ↔ Map ↔ Relocate ↔ Settings
```

Horizontal touch swipes navigate between these top-level pages, without wrapping at the ends. Map gestures take precedence inside the map container. Active confirmation dialogs and the photo lightbox block page swipes. Record Detail is a separate view; a right swipe returns to Records.

### Home

Select an existing project and username, or choose the corresponding New option and enter a name. Starting Survey commits the identity selection. Project and username names are reused case-insensitively when created through these controls.

Home actions:

| Top left | Top right |
| --- | --- |
| survey | delete project |
| export data | import project |

Starting Survey enables tracking for named projects other than `miscellaneous`. Navigation directly through the Survey tab does not itself start tracking.

### Survey

Observation categories are:

- lithic
- ceramic
- faunal
- metal
- groundstone
- tar (stored as `TAR`)
- feature
- other

Tap a category to save an observation at the latest browser geolocation fix. Fixes older than 10 seconds are blocked at the initial tap. Horizontal accuracy greater than 5 meters triggers a confirmation dialog. Simulated demo fixes cannot be saved as observations.

The location box reports UTM or latitude/longitude, elevation labeled as ellipsoid height, and horizontal position error. This altitude is supplied by browser geolocation; the app performs no geoid correction or independent vertical-datum verification.

Accuracy indicators use the browser-reported horizontal error:

| Error | Display |
| --- | --- |
| 5 m or less | High / green |
| Over 5 m through 10 m | Moderate / yellow |
| Over 10 m | Low / red |
| Unavailable or stale | Neutral |

### Records and Record Detail

Records are restricted to the active project. Search by record metadata or notes, filter by category, or filter by local date. Open a record to review its coordinates, edit notes, attach photographs, relocate it, or delete it after confirmation.

The list and detail views show local observation time rather than a separate UTC time row. Record IDs remain UTC-derived identifiers.

### Map

MapLibre displays project observation markers and the current location. Available raster basemaps are:

- OpenTopoMap (initial basemap)
- Esri World Imagery (Satellite)

Use the basemap toggle or Center control. Marker popups open record details. Map rendering requires working MapLibre files and browser WebGL support. Provider attribution must remain visible.

### Relocate

Open Relocate from a record to select that record as the target. Before selecting a record, the default demonstration target is Poverty Point; it is not a newly recorded observation.

The page reports target type and notes, target/current horizontal error, distance, bearing, and a directional pointer. TN and MN labels occupy different radii. The startup readout reports the first captured position, its horizontal error, declination, and declination source/date.

**Do not rely on the compass as a precision navigation instrument.** See the compass limitations below.

### Settings

Choose UTM or latitude/longitude position display and meters or feet. Save the selection. Not all detail fields follow the units preference: Record Detail elevation and error are rendered in meters, and UTM coordinates remain in meters.

## Observation timestamps

New observations store:

| Field | Meaning | Example |
| --- | --- | --- |
| `date.time` | UTC timestamp | `2026-12-04T20:23:10.123Z` |
| `date.time.local` | Device-local timestamp with offset | `2026-12-04T14:23:10-06:00` |

The local format is ISO 8601 with an explicit UTC offset. UTC includes milliseconds; local formatting omits them. Local time reflects the device timezone, which may differ from the geographic timezone of the observation.

For older/imported records without `date.time.local`, the application derives the display/export value from UTC using the device's timezone at conversion. This does **not** recover an unknown original observation timezone and is not persisted as a migration. Invalid legacy timestamps can fall back to their original string.

## Photographs

Attach photographs from Record Detail. Files may be captured by the device camera or selected through the browser file picker. Large images are compressed toward a 1,600-pixel maximum dimension, using JPEG quality 0.85 when compression reduces file size. Smaller images may be retained unchanged.

Photographs are primarily stored as blobs in IndexedDB. A localStorage data-URL fallback is used when IndexedDB is unavailable. Thumbnails open a full-image lightbox with previous/next controls and horizontal swiping.

**Known issue:** compression can produce JPEG data while the exported filename retains the original extension. Do not assume filename extension always identifies the actual image encoding.

## Tracking and wake lock

When enabled, the application attempts to append a track point every 5 seconds while a fresh location fix is available. Tracking is disabled for `miscellaneous`.

A screen wake lock is requested when tracking is active and supported, and reacquired on return to visibility. A wake lock is not a guarantee of background geolocation. Operating systems and browsers may suspend location updates and timers when the application is hidden or the device locks. Tracking is an in-memory state and is not restored automatically after reload.

## Declination lookup and fallback

At the first captured startup position, the application requests declination from:

```text
https://www.ngdc.noaa.gov/geomag-web/calculators/calculateDeclination
```

The request supplies latitude, longitude, JSON result format, and a key embedded in the source; other calculator parameters are omitted. The fetch uses a 7-second abort timer for the response request. Network access, endpoint behavior, key validity, and cross-origin permission must be verified in deployment. The source label is the application's hard-coded `NOAA WMM Model` label, not a parsed model/version declaration from the response.

Fallback order:

1. Live declination response.
2. Last cached declination value.
3. `NA` and `declination could not be determined.`

The cache is shared across projects and locations and has no age or distance validity check. Its date is the device-local date when the successful response was processed. For a legacy cached value without a stored date, V1q substitutes today's date; that is **not** evidence of the original determination date.

The initial position is the first captured fix, not necessarily the exact position at launch. In demo mode it can be simulated and remain so even if real geolocation arrives later. While a calculation is pending, the current UI can briefly show the failure text before the request resolves.

### Compass correctness limitation

V1q offsets the MN track by negative declination relative to TN, while target-pointer and TN rotations use `magneticHeading` without an explicit magnetic-to-true correction or sensor-reference classification. Device heading references differ, so correct TN/MN placement and target-pointer alignment are **not established** by this implementation. Validate sign conventions and heading reference handling before navigation use. Radial label separation is a visual change, not proof of navigational accuracy.

## Export and import

### Export

Export data downloads `<project>_export.zip` containing:

```text
records.csv
photos.csv
tracking.csv
projectMetadata.txt
<project>.point
photos/
```

`records.csv` includes:

```text
record.id,project,username,type,latitude,longitude,UTM.zone,UTM.east,UTM.north,ellipsoidHt,error.m,positionSource,date.time,date.time.local,notes
```

Both UTC and local observation timestamps are exported. Tracking and photograph timestamps remain UTC fields; V1q does not add local timestamps to those datasets.

The native `.point` file is itself a ZIP archive containing `project.json` and available photographs. It retains project records, tracks, and photo metadata for re-import. Project metadata includes project name, device identifier, inferred make/model, and creation time.

### Import

The importer supports native ZIP-based `.point` archives, export ZIPs containing a `.point` archive, and compatible legacy JSON manifests. A CSV alone is not a supported project import.

Records are deduplicated globally by `record.id`; tracks by project plus UTC time. Photos are stored by photo ID. The imported project becomes active, while the current username remains unchanged. Import is not an atomic transaction across stores, so an interrupted or failed import can be partial.

**Known metadata issue:** the importer creates default project metadata before checking whether imported metadata should be inserted; consequently original imported metadata may not replace the newly created local entry.

## Delete records and projects

Deleting a record requests removal of the record and associated photos after confirmation.

Delete project acts on the project selected on Home. After confirmation, it attempts to remove project records, their photos, track points, metadata, and project-list entry. If the active project was deleted, it switches to the first remaining project. The `miscellaneous` project is reinserted into the project list if absent; deleting it clears its associated data but does not permanently remove that reserved project option.

### Deletion limitations requiring validation

- Deletion spans localStorage and IndexedDB without a shared transaction or rollback.
- Several storage operations return failure flags that the deletion handlers do not inspect. A success toast is therefore not proof that every operation succeeded.
- Cached selected-record, photo, relocation, and map state is not comprehensively reset after project deletion.
- Project deletion does not immediately refresh tracking/wake-lock state; switching to `miscellaneous` may leave a prior wake lock until another tracking refresh.
- Photos are associated with record IDs, not separately with project names; imported ID collisions require particular care.

Export and verify the project before any destructive operation. Test deletion on disposable data rather than irreplaceable field records.

## Browser storage

Application data uses these localStorage keys:

```text
point.records.v4
point.projects.v4
point.usernames.v4
point.settings.v4
point.track.v4
point.device_id.v4
point.project_metadata.v4
point.photos_fallback.v4
point.last_declination.v4
point.last_declination_date.v4
```

Primary photo storage:

```text
IndexedDB database: PointDB_v1
Database version: 2
Object store: photos
Index: byRecord → recordId
```

**Upgrade warning:** the IndexedDB upgrade handler deletes and recreates an existing photo store. Upgrading an older database can therefore discard its stored photographs. Export and verify photos using the old version before deploying over existing field data.

Storage is tied to the browser profile and site origin. Moving to another host, protocol, or port can expose a different data store rather than the previous records.

## Offline maps and service-worker deployment

Offline behavior depends on the deployed `sw.js`; `index.html` alone does not cache map tiles.

The companion service worker created during V1p uses:

- Cache-First for app assets.
- Stale-While-Revalidate for the app entry page.
- Stale-While-Revalidate for OpenTopoMap and Esri World Imagery tile URLs.
- A shared tile cache capped at 400 entries, retained across app-cache upgrades.
- Deduplication of equivalent OpenTopoMap a/b/c tile hosts.
- Waiting updates rather than unconditional activation during an active survey.

Only successfully cached, retained tiles are available offline. Each zoom level requires separate coverage. A 400-entry cap is not a byte-size guarantee; browser eviction and storage quotas still apply. Opaque responses cannot be inspected for HTTP status correctness. Check provider terms before sustained offline caching or any prefetching; the companion worker does not implement bulk area downloads.

For V1q deployment, review and bump the companion worker's app-cache version (originally `v1p-1`), review its optional asset list, and confirm the intended worker activates. Its original explicit precache list includes the 192-pixel icon but not both 512-pixel icons. Cached old HTML can be served on an initial load while revalidation runs. Do not clear all site data as an update troubleshooting step without a verified backup.

## Demo mode

Append `?demo` to the application URL to enable simulated positions and rotating demo headings. Simulated observation saves are blocked, but simulated track points can be logged if tracking is enabled for a non-miscellaneous project. Real geolocation can replace the simulated location stream. Demo mode is not a complete sandbox; use disposable projects and inspect `positionSource`.

## Pre-field acceptance checklist

- [ ] Verify the V1q badge and intended service-worker version on every device.
- [ ] Back up older data and photographs before upgrading.
- [ ] Confirm project and username on every working page.
- [ ] Record disposable observations and verify local/UTC timestamps and local-date filtering.
- [ ] Confirm timezone, daylight-saving behavior, and legacy timestamp handling.
- [ ] Attach, view, export, and re-import several photographs; inspect actual image formats.
- [ ] Inspect exported CSVs and compare record/photo counts with the project.
- [ ] Test successful and failed declination lookups, dated cache fallback, and no-cache errors.
- [ ] Independently validate TN/MN placement and target bearings against a trusted reference.
- [ ] Test project deletion, cancellation, storage failure, active tracking, and stale selection cleanup.
- [ ] Test map panning, page swipes, modal blocking, and photo swipes.
- [ ] View both basemaps at intended zoom levels; disconnect, reload, and test cached coverage.
- [ ] Test tracking with the app visible, hidden, and device locked; document interruptions.
- [ ] Copy a verified export off-device before beginning production work.

## Troubleshooting

| Symptom | Checks |
| --- | --- |
| Location never arrives | HTTPS/localhost, site permission, device location services, open-sky reception |
| Map does not render | MapLibre files, module dependencies, WebGL availability, browser console |
| Blank map offline | Correct area/zoom was cached, worker controlled requests, tile eviction, storage limits |
| Export/import unavailable | `jszip.min.js` loaded and defines `JSZip` |
| Photos missing | Correct browser/origin, IndexedDB availability, prior upgrade, fallback migration, verified export |
| Old version appears | Service-worker waiting/active states, cache version, revalidation and reload |
| Declination is unavailable | Network, endpoint/key behavior, cross-origin restrictions, cached value availability |
| Tracking stops in background | Browser/OS suspension; wake lock does not guarantee background execution |

## Privacy and attribution

Coordinates, device identifiers, usernames, notes, and photographs can be sensitive research data. Exports contain these data in ordinary ZIP/CSV/JSON files, without application-provided encryption. Protect exports according to project access and archaeological-site confidentiality requirements.

NOAA lookup transmits the startup coordinates to NOAA. Basemap tile requests disclose the viewed map area to the relevant providers. Local record storage is not itself an automatic cloud synchronization feature.

Retain OpenTopoMap/OpenStreetMap and Esri/source attributions. Third-party libraries, imagery, map data, and logos are governed by their respective terms. No software license for Point is established by this README; obtain authorization from the project owner before redistribution.
