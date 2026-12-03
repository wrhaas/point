# Point V1p

**Open archaeology siteless survey**  
Forager Archaeology Lab  
https://www.foragerarchaeology.org

Point is a browser-based progressive web application for recording archaeological survey observations, attaching photographs, recording tracks, reviewing project maps, and returning to recorded locations.

This README documents the V1p `index.html` generated for this project. It describes source-level behavior, not certification from browser or field testing. The service worker and manifest are separate supporting files and must be verified alongside this release.

> **Before field deployment:** export existing data, test the complete installation on the devices to be used, and review the compass limitations below. Browser storage is not a permanent backup.

## Files and deployment

Serve the following directory over **HTTPS**, or use localhost for development:

```text
point/
├── index.html
├── sw.js
├── manifest.webmanifest
├── jszip.min.js
├── WMPcompass.png
├── fal_logo.png
├── icons/
│   └── icon-192.png
└── mapLibre/
    ├── maplibre-gl.mjs
    └── maplibre-gl.css
```

- `index.html`: V1p interface and application logic.
- `sw.js`: separately supplied service worker for application and raster-tile caching.
- `manifest.webmanifest`: application installation metadata.
- `jszip.min.js`: JSZip, required for project ZIP export and import.
- `mapLibre/`: matching official MapLibre GL JS module and stylesheet. Include any additional assets required by the selected distribution.
- `WMPcompass.png`: application logo and relocation pointer.
- `fal_logo.png`: laboratory logo.
- `icons/icon-192.png`: icon referenced by the supplied manifest.

V1p imports `./mapLibre/maplibre-gl.mjs`; it does not load a separate custom `gl.js` file. Preserve filename capitalization on case-sensitive hosts.

Open `index.html` through the web server rather than directly through a `file://` URL. Confirm location access, map rendering, JSZip loading, and service-worker registration in browser developer tools. Installation availability varies by browser and manifest support; a 512-pixel icon may also be needed for some installability checks.

## Getting started

1. Open Point and allow location access.
2. Select an existing project and username, or create new ones.
3. Press **survey**.
4. Wait for a fresh location fix before recording observations.
5. Export project data regularly and copy downloaded archives to independent storage.

The home instructions read:

> Select a project and username to start your survey. Be sure to export your survey data regularly to avoid data loss.

The `miscellaneous` project is available by default. Tracking is disabled for this project.

## Navigation

The bottom navigation contains these pages in order:

**Home → Survey → Records → Map → Relocate → Settings**

Horizontal swipes move forward or backward through that sequence without wrapping at either end. Swipe detection requires more than 60 pixels of horizontal movement and horizontal movement greater than 1.4 times vertical movement.

- Swipes inside the interactive map are reserved for map interaction. Use the navigation bar or swipe outside the map to change pages.
- Active photo, deletion, and low-accuracy dialogs suppress page-swipe handling.
- On a record-detail page, a right swipe returns to Records; a left swipe has no page-navigation action.
- Gesture behavior requires testing on target devices, especially around text editing, multitouch, and operating-system edge gestures.

Home contains **survey**, **export data**, and **import project** buttons. The Records and Map pages have no top back buttons. Record details retain a back button and photo/relocate actions, but no map button.

## Recording observations

Survey supports these record types:

- lithic
- ceramic
- faunal
- metal
- groundstone
- tar (stored as `TAR`)
- feature
- other

Tap a type to save an observation with its project, username, location, timestamp, position source, and reported horizontal error. Records use UTC-derived identifiers and UTC timestamps.

A real location fix must be no more than 10 seconds old at the initial recording attempt. When reported horizontal error exceeds 5 meters, a confirmation dialog offers **cancel** or **record**. The confirmed record uses the location captured at the original tap, not a replacement fix.

The survey location box displays coordinates and:

```text
elevation: <value> <units> (ellipsoid height)
```

The altitude is device-reported and is labeled as WGS84 ellipsoid height by the application. It is not a surveyed or geoid-corrected orthometric elevation. Missing values display as `NA`.

### Location quality labels

| Reported horizontal error | Label |
| --- | --- |
| Up to 5 m | High / green |
| Greater than 5 m through 10 m | Moderate / yellow |
| Greater than 10 m | Low / red |
| Unavailable or stale fix | Neutral status |

These labels describe browser-reported accuracy, not independently verified positional accuracy.

## Tracking

For projects other than `miscellaneous`, pressing the home **survey** button enables tracking. The tracking button toggles it thereafter. Entering Survey through navigation does not itself enable tracking.

Track logging is attempted every 5 seconds while enabled, provided a location fix exists and is fresh. Each point includes project, username, UTC time, coordinates, altitude, error, and position source.

Point requests a screen wake lock where supported while tracking. Wake lock requests can fail or be released by the browser. **Background tracking is not guaranteed:** operating systems may suspend timers or location delivery when the app is backgrounded or the screen locks.

## Records, notes, and photographs

Records can be searched and filtered by type and UTC date. Open a record to inspect its details, edit and save notes, attach photos, relocate it, or delete it.

Photo input requests an environment-facing camera where supported; device and browser behavior may differ. Photos can be compressed to a maximum dimension of 1600 pixels using JPEG quality 0.85 when the resulting image is smaller. Small images can be retained unchanged.

Photos are primarily stored in IndexedDB, with a localStorage data-URL fallback. Thumbnails open a full-screen viewer with previous/next controls and horizontal photo swiping.

### Deletion

**delete record** opens a confirmation dialog. Confirming attempts to remove the record and its associated photographs, then returns to Records. There is no undo. Track points are not removed by record deletion.

The current deletion workflow spans localStorage and IndexedDB rather than a single atomic transaction. Some storage failures are not propagated to the user, so verify removal and export beforehand when data preservation matters.

## Maps

Point uses MapLibre with two raster basemaps:

- **Hiking:** OpenTopoMap.
- **Satellite:** Esri World Imagery.

The map shows project-record symbols and a live user-location marker when available. Record popups link to detail pages. Controls switch basemaps and center on the latest user position.

Without a current location, the initial map view is near Poverty Point, Louisiana. Record coordinates remain locally stored independently of whether background tiles are available.

Provider attribution is displayed on the map. Observe provider usage, licensing, and caching policies; the application does not grant permission for unrestricted tile downloading.

## Relocation and declination

Relocate displays record ID, Type, Notes, target horizontal error, current horizontal error, distance, bearing, and a compass-style pointer. A default Poverty Point target is available until another target is selected.

At the bottom, Point reports:

- Latitude and longitude from the first location fix received during that app session.
- Horizontal error associated with that first fix.
- Declination and its source.

The first received fix is the application's approximation of the position at app opening; it is not necessarily measured at the exact launch instant.

### NOAA lookup and fallback

The application requests declination from NOAA's geomagnetic calculation endpoint using startup coordinates and otherwise relies on endpoint defaults:

```text
https://www.ngdc.noaa.gov/geomag-web/calculators/calculateDeclination
```

Reference calculator:

https://www.ngdc.noaa.gov/geomag/calculators/magcalc.shtml

A 7-second abort timer covers the initial fetch response. A successful numeric result is cached locally. If the request fails, Point uses the last cached value. With no usable cached value, it displays `NA` and:

```text
declination could not be determined.
```

Source labels include `NOAA WMM Model`, `Last cached calculation`, or `NA`. The cached value has no stored coordinates or age, so it may not be appropriate after traveling to a new field location. API accessibility, credentials, CORS behavior, and model defaults require live verification.

### Important compass limitations in V1p

V1p adds TN and MN labels, but the current implementation needs correction before being relied on for directional guidance:

1. The target bearing is referenced to true north, but the pointer subtracts `magneticHeading` without applying declination to reconcile the reference frames.
2. The TN dial also rotates directly from `magneticHeading` without that correction.
3. The MN marker uses a negative declination offset and transforms about the label rather than a properly centered compass pivot. Its displayed position is not a validated representation of magnetic north.
4. Heading reference and sensor behavior vary by platform and must be verified rather than inferred solely from the variable name.
5. TN and MN labels can overlap near zero declination.

Use the displayed geographic coordinates and independent navigation equipment until these issues have been corrected and tested against known headings. The earlier blanket QC pass should not be treated as evidence of field validation.

## Settings and units

Settings provide:

- UTM or latitude/longitude display (the latter is labeled `Polar grid` in the selector).
- Meters or feet for supported display values.

Stored coordinates and CSV distance fields remain in meters. **Known limitation:** the survey UTM display changes its unit suffix to feet without converting the easting and northing numbers. Treat those UTM numbers as meters regardless of that suffix until corrected. Record-detail distance fields also remain displayed in meters.

## Export and import

### Export

**export data** downloads a project-specific ZIP containing:

```text
<project>_export.zip
├── records.csv
├── photos.csv
├── tracking.csv
├── projectMetadata.txt
├── <project>.point
└── photos/
    └── <photo files>
```

The nested `.point` file is itself a ZIP archive containing `project.json` and photo files. Its manifest identifies the release as `V1p`.

`records.csv` fields:

```text
record.id,project,username,type,latitude,longitude,UTM.zone,UTM.east,UTM.north,ellipsoidHt,error.m,positionSource,date.time,notes
```

`photos.csv` fields:

```text
photo.id,record.id,photo.file,date.time,notes
```

`tracking.csv` fields:

```text
time.utc,latitude,longitude,ellipsoidHt,error.m,positionSource
```

Tracking exports are filtered to the selected project even though the tracking CSV does not include a project column. Metadata includes project name, browser-profile device identifier, inferred device make/model, and creation timestamp. The device identifier is generated locally; it is not a hardware serial number.

### Import

**import project** accepts native project ZIP bundles, master export ZIPs containing a `.point` archive, and compatible legacy JSON bundles.

- Records are merged by `record.id`; existing IDs are not updated.
- Track points are deduplicated by project and UTC timestamp.
- Photographs are restored to photo storage.
- Existing local project metadata is preserved.
- The imported project becomes active.

Imports are not atomic. A failure may leave partially imported content. Export local work before importing, and verify record and photo counts afterward.

## Local storage and privacy

Application data is stored per browser profile and origin using:

- localStorage keys under `point.*.v4`.
- IndexedDB database `PointDB_v1`, schema version 2, object store `photos`.
- Cache Storage managed separately by the service worker.

Changing the site's origin, clearing site data, using private browsing, or browser storage eviction can make local data unavailable. There is no built-in cloud synchronization or account-based recovery.

Map providers receive tile requests identifying the viewed area. NOAA receives startup coordinates for the declination calculation. The laboratory footer links to an external site. Exported files may contain sensitive archaeological locations, usernames, tracks, and photographs; handle and share them accordingly.

**Upgrade caution:** the current IndexedDB upgrade handler deletes and recreates an existing photo store when an upgrade is triggered. Export photographs before upgrading from an older schema. Normal openings at the same schema version do not execute that handler.

## Offline operation

`index.html` registers `./sw.js`. Offline behavior depends on successful installation and control by that separate worker, plus availability of every required local dependency.

The supplied worker is designed to use:

- Cache-first loading for app scripts, styles, images, and fonts.
- Stale-while-revalidate loading for the app HTML.
- Stale-while-revalidate loading for OpenTopoMap and Esri World Imagery tiles.
- A shared tile cache limited to 160 entries.

Previously viewed tiles are available only while retained in that cache. Different layers and zoom levels use different tiles; older entries may be evicted. Viewing a field area online does not guarantee complete offline coverage. The worker does not bulk-download field areas.

The worker intentionally waits to activate an update rather than forcing replacement during a survey. Cache-first application assets require careful cache-version management when deploying changed dependencies.

## Demo mode

Append `?demo` to the URL to enable simulated location and heading behavior:

```text
https://your-host.example/point/index.html?demo
```

A real location fix stops the simulated location timer. Simulated positions cannot be saved as observation records, but the tracking routine does not exclude them; inspect `positionSource` in demonstration exports. The first simulated fix can also become the startup position used for declination. Keep demonstration data separate from field projects.

## Pre-field acceptance checklist

- [ ] Back up existing data before deployment or schema changes.
- [ ] Confirm all local assets load with no console errors.
- [ ] Verify location and heading permissions on each target device.
- [ ] Test new and existing project/username selection.
- [ ] Record high- and low-accuracy observations and verify confirmation behavior.
- [ ] Attach a photo, reload, and verify it remains viewable.
- [ ] Save notes and verify them after reload.
- [ ] Test record deletion using disposable data.
- [ ] Verify tracking and miscellaneous-project disabling.
- [ ] Test all navigation buttons, page swipes, photo swipes, and map gestures.
- [ ] Correct and validate the compass and feet/UTM issues described above.
- [ ] Check NOAA success, cached fallback, and no-cache failure states.
- [ ] Test offline app reload and offline tile viewing separately, for both basemaps.
- [ ] Export and import a disposable project; compare records, tracks, and photos.
- [ ] Copy a verified backup outside the browser and device.

## V1p interface changes

- Removed Records and Map shortcuts from Home.
- Updated Home instructions to emphasize project selection and regular export.
- Relabeled the Survey altitude readout as elevation with an ellipsoid-height qualifier.
- Added horizontal navigation swipes in bottom-navigation order.
- Removed the map shortcut from record details.
- Added TN/MN compass labels, declination source, startup horizontal error, and Notes beneath Type on Relocate.
- Removed Records-page Home and Settings shortcuts.
- Removed Records- and Map-page back buttons.

No software license is declared in this README. Check project licensing separately; third-party dependencies and map data retain their respective licenses and terms.
