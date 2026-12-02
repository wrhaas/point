# Point V1o

**Open archaeology siteless survey**  
Forager Archaeology Lab  
https://www.foragerarchaeology.org

Point is a browser-based progressive web application (PWA) for recording archaeological observations with device location, notes, photos, survey tracks, mapping, and relocation tools.

This README describes the V1o `index.html` generated in this conversation. It documents implementation behavior; it does not certify browser/device testing or full non-regression against V1n.

## Features

- Project and username selection.
- One-tap recording of lithic, ceramic, faunal, metal, groundstone, TAR, feature, and other observations.
- GNSS accuracy display and confirmation for points with reported error greater than 5 meters.
- Project records with search, type/date filters, editable notes, and photos.
- Record deletion with confirmation and associated-photo cleanup.
- Project mapping with topographic and satellite basemaps.
- Relocation using distance, target bearing, and device orientation.
- Startup latitude/longitude and NOAA magnetic declination readout with cached fallback.
- Project data export and native project import.
- Icon-only bottom navigation for home, survey, records, map, relocate, and settings.

## Files and hosting

Deploy the generated `index.html` with the existing supporting files:

```text
project-root/
├── index.html
├── README.md
├── manifest.webmanifest
├── sw.js
├── jszip.min.js
├── WMPcompass.png
├── fal_logo.png
├── icons/
│   └── icon-192.png
└── mapLibre/
    ├── maplibre-gl.css
    ├── maplibre-gl.mjs
    └── [any additional files required by your MapLibre build]
```

These supporting assets are referenced by the HTML but are not supplied by the HTML itself. Keep any other assets referenced by the existing manifest, service worker, or MapLibre distribution.

Serve the application over **HTTPS**, or use **localhost** for development. Opening `index.html` directly with a `file://` URL is not a supported deployment approach for the app's location, module-loading, and service-worker workflows.

For a local development server, if Python is installed:

```sh
python -m http.server 8000
```

Open `http://localhost:8000`. On another device, an HTTP LAN address is generally not equivalent to localhost; use HTTPS for mobile testing.

### Updating an existing deployment

1. Export important project data before replacing application files.
2. Replace `index.html` with V1o while retaining supporting assets.
3. Review the existing service worker's cache/update strategy so clients receive the new HTML.
4. Verify the displayed version is `V1o PWA`.
5. Test permissions, recording, photos, export/import, and deletion on the intended field devices.

Avoid clearing site data as an update method unless all local projects have been backed up.

## Permissions and browser requirements

Allow location access for recording and tracking. Device compass access may require a separate permission prompted by a user action, especially on iOS. Photo capture and file-selection behavior depend on the browser and device.

The app uses these APIs where available:

- Geolocation
- IndexedDB and localStorage
- Device orientation
- Screen Wake Lock
- Service workers
- WebGL through MapLibre

Screen Wake Lock is a best-effort mechanism, not a guarantee of continuous tracking. Mobile browsers may suspend JavaScript or geolocation when the app is backgrounded or the device is locked.

## Field workflow

### 1. Select an identity

On Home, choose or create a project and username. Both are attached to saved observation records and tracking records.

The Home layout is:

```text
┌─────────────────────────────┐
│           survey            │
├──────────────┬──────────────┤
│   records    │     map      │
├──────────────┼──────────────┤
│ export data  │ import project│
└──────────────┴──────────────┘
```

The V1o implementation labels the import button `import project`.

### 2. Record observations

1. Open Survey and wait for a location fix.
2. Tap an observation type.
3. If reported horizontal error exceeds 5 meters, confirm or cancel recording.
4. Open Records to add notes or photos.

Observation recording rejects fixes older than 10 seconds and simulated demo positions. A fix with an unavailable accuracy value is not blocked solely for missing accuracy.

Accuracy labels use the following thresholds:

| Reported error | Quality |
|---|---|
| Up to 5 m | High / good |
| Greater than 5 m through 10 m | Moderate |
| Greater than 10 m | Low / poor |
| Unavailable | No GNSS / unavailable |

Reported accuracy is device-provided and is not a guarantee of archaeological survey precision.

### 3. Manage tracking

Tracking attempts to save a fresh location every 5 seconds while enabled. It is disabled for the `miscellaneous` project.

The Home **survey** button starts tracking for non-miscellaneous projects. The bottom-navigation Survey action opens Survey but does not explicitly start tracking. Use the tracking button to verify the current state.

Navigating away from Survey does not itself stop active tracking. Explicitly turn tracking off when finished. Tracking state is not restored as active after an app reload.

### 4. Review records and photos

Records are scoped to the active project and can be filtered by text, type, and UTC date. Open a record to edit notes, attach a photo, or relocate it. Photo thumbnails open a full-screen viewer with previous/next controls and swipe support.

Images may be resized to a maximum dimension of 1600 pixels and JPEG-compressed when this reduces size. Export important photos before clearing browser data.

### 5. Delete a record

Open its detail page, select **delete record**, and confirm. The implementation removes the observation and attempts to remove its associated photos from IndexedDB and localStorage fallback storage. It then returns to Records.

Deletion has no undo and does not remove survey tracking points. Importing an older project backup can restore a deleted record because imports merge records by ID.

**Known reliability limitation:** the current deletion handler does not check the record-storage write result, and photo-deletion errors may be caught without surfacing failure. A success toast is therefore not proof that every deletion was durably committed. Back up data and verify deletion before relying on this workflow for sensitive data removal.

### 6. Use the map

The Map page displays active-project records and a live user-location marker. Select a record marker to open its popup and view its details.

Basemaps:

- **Hiking:** OpenTopoMap raster tiles.
- **Satellite:** Esri World Imagery raster tiles.

The basemap button names the layer it will switch to. Basemap availability depends on network access and provider service availability. This HTML does not implement a dedicated offline tile-download feature.

### 7. Relocate an observation

Select **relocate** from a record detail page. The view shows distance, target bearing, target/current reported GNSS error, and an orientation-driven pointer. The default target is Poverty Point until another target is selected.

Keep the phone oriented consistently and verify its compass calibration. Pointer glow reflects distance relative to combined current/target accuracy when available, otherwise fixed distance thresholds; it does not independently validate target identification.

**Important heading limitation:** the current pointer calculation subtracts the device heading directly from a true-north target bearing. The fetched declination is displayed but is **not applied** to heading correction. Device heading reference varies by platform, so this should not be treated as a validated true-north navigation instrument.

## Startup location and magnetic declination

The Relocate page reports the first location received after app initialization. This is a first available fix, not an exact measurement of position at the instant the app opened. It remains fixed for that app session.

The app requests declination from NOAA's geomagnetic calculator service:

- Calculator: https://www.ngdc.noaa.gov/geomag/calculators/magcalc.shtml
- JSON endpoint: `https://www.ngdc.noaa.gov/geomag-web/calculators/calculateDeclination`

The request supplies latitude, longitude, JSON output, and the key embedded in the generated source. Date, elevation, and model options are omitted to accept service defaults. The request abort timeout is set to 7 seconds while awaiting response headers; it is cleared before the JSON body is parsed.

Fallback order:

1. Display a successful live declination and attempt to save it locally.
2. If the request fails, display the last cached declination.
3. If there is no cached value, display `NA` and `declination could not be determined.`

Positive declination is displayed as east; negative declination as west.

### Declination limitations

- Browser CORS access and continued acceptance of the embedded key are not guaranteed. Confirm service access from the deployed origin.
- The cached value stores only a number, without its original location or calculation date. It may be unsuitable after travel or substantial elapsed time.
- Latitude and longitude are sent to NOAA for this calculation.
- If no position is ever received, the current implementation remains in its waiting state rather than running the cached/error fallback. Test denied/unavailable geolocation explicitly.
- Declination is a readout only; it does not correct the relocation pointer in this version.

## Settings and coordinates

Settings provides UTM or polar/latitude-longitude display selection and meter/foot unit selection. Coordinates use WGS84. Ellipsoid height is device-reported and may be unavailable; it is not necessarily elevation above mean sea level.

**Known display limitation:** in the live UTM readout, changing units to feet changes the displayed unit suffix but does not convert the easting/northing numbers. Treat stored/exported UTM coordinates as meters. Distance, accuracy, and ellipsoid-height display conversions use the unit-conversion helper.

## Local storage and backups

Data is stored in the browser profile for the application's origin. It is not automatically synchronized or uploaded as a project backup. Clearing site data, changing origins, private-browsing behavior, storage eviction, or device loss can make data unavailable.

### localStorage keys

| Key | Purpose |
|---|---|
| `point.records.v4` | Observation records |
| `point.projects.v4` | Project names |
| `point.usernames.v4` | Usernames |
| `point.settings.v4` | Identity and display settings |
| `point.track.v4` | Tracking records |
| `point.device_id.v4` | Local device identifier |
| `point.project_metadata.v4` | Project metadata |
| `point.photos_fallback.v4` | Photo fallback data |
| `point.last_declination.v4` | Last successful declination |

### IndexedDB

- Database: `PointDB_v1`
- Version: `2`
- Photo store: `photos`
- Primary key: `photoId`
- Record index: `byRecord`, using `recordId`

When IndexedDB photo writes fail, the app attempts localStorage fallback, which has limited capacity. Existing fallback photos are migrated when possible.

**Migration caution:** the version-2 upgrade handler deletes and recreates an existing photo object store. Upgrading from an older database can lose photos held only in that store. Export before upgrades; this README does not certify legacy photo preservation.

## Export

**export data** downloads `<project>_export.zip` containing:

```text
<project>_export.zip
├── records.csv
├── photos.csv
├── tracking.csv
├── projectMetadata.txt
├── <project>.point
└── photos/
    └── [photo files]
```

The `.point` file is itself a ZIP archive containing `project.json` and a `photos/` directory. It is the native re-import format. Photos appear in both the outer export and native bundle, increasing export size.

### CSV fields

`records.csv`:

```text
record.id,project,username,type,latitude,longitude,UTM.zone,UTM.east,UTM.north,ellipsoidHt,error.m,positionSource,date.time,notes
```

`photos.csv`:

```text
photo.id,record.id,photo.file,date.time,notes
```

`tracking.csv`:

```text
time.utc,latitude,longitude,ellipsoidHt,error.m,positionSource
```

Dates/times are UTC ISO strings. Missing numeric values are exported as `NA`. Meter-valued CSV fields are formatted to two decimal places. Tracking CSV omits project/username columns; those values remain in the native project's track objects.

## Import

Use **import project** to select a native `.point` archive or an outer export ZIP containing one. The importer also attempts compatible JSON manifests.

Import behavior:

- Registers the project if needed.
- Merges observations by `record.id`.
- Merges tracks by project plus UTC timestamp.
- Restores photo entries and available image payloads.
- Preserves existing local project metadata when already present.
- Switches the active project to the imported project.

Import is not a transactional restore: failures can leave a partial import. Existing observations with matching IDs are retained rather than updated from the incoming file. Back up local data before importing and verify record/photo counts afterward.

## Offline and PWA behavior

The HTML registers `./sw.js` and links `manifest.webmanifest`. Installation, app-shell caching, update behavior, and offline asset availability depend on those external files and were not established by inspecting the generated HTML alone.

Local records/photos do not inherently require a network connection once the application and dependencies are loaded. However:

- New basemap tiles generally require internet access unless separately cached.
- A new NOAA declination calculation requires internet access.
- The app cannot guarantee background tracking while the device is locked.

Test offline behavior on the actual deployment before fieldwork.

## Demo mode

Add `?demo` to the application URL to enable simulated position and heading:

```text
https://your-host.example/index.html?demo
```

Demo positions are rejected by observation recording. Tracking does not have the same simulated-position rejection, so demo tracks can be saved if tracking is active. Demo coordinates may also trigger the startup declination request. Use a separate test project and browser profile.

## Other implementation notes

- The bottom navigation is monochrome, but its icons inherit muted/ochre colors rather than literal white. The map icon contains no blue; a strict white-icon requirement is not fully satisfied by the current CSS.
- Fixed bottom bars do not include explicit device safe-area inset handling. Test layout on notched devices and with the on-screen keyboard.
- Some photo fallback read paths differ from the combined all-photo read path. Verify newly attached photos remain visible after reload and are present in exports, especially when IndexedDB fails.
- Compass accuracy, GNSS accuracy, storage reliability, and external-service availability require device testing.

## Pre-field checklist

- [ ] Verify V1o loads from the intended HTTPS origin.
- [ ] Verify all supporting assets and dependencies load.
- [ ] Confirm location and orientation permissions.
- [ ] Record a test point, add notes/photo, reload, and verify persistence.
- [ ] Verify tracking starts/stops as intended and is disabled for miscellaneous.
- [ ] Verify map markers and both basemaps.
- [ ] Test NOAA live lookup, cached fallback, and no-cache failure.
- [ ] Verify deletion and associated-photo removal using disposable records.
- [ ] Export and test import into a separate browser profile.
- [ ] Confirm offline launch behavior and service-worker update behavior.
- [ ] Export backups regularly and store copies off-device.

## Privacy and responsible use

Records may contain sensitive archaeological locations, usernames, device metadata, notes, and images. Protect exports and devices accordingly. NOAA receives startup coordinates for declination lookup, and basemap providers receive tile requests that reveal map-view regions. Do not assume the app is network-isolated.

Use the application as a field documentation aid, not as a substitute for validated navigation equipment, survey controls, institutional data-management requirements, or archaeological site-protection procedures.

## License

No application license was specified in the supplied source. Obtain permission from the project maintainer before redistribution or reuse beyond authorized purposes. Third-party libraries and basemaps remain subject to their respective licenses, attribution requirements, and terms of service.
