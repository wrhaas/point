# Point V1r

**Open archaeology siteless survey**  
Forager Archaeology Lab — https://www.foragerarchaeology.org

Point is a browser-based field survey application for recording archaeological observations, attaching photos and notes, viewing project records on a map, recording survey tracks, and relocating observations.

This README describes the V1r `index.html` source supplied in this conversation. It is documentation based on source inspection, not certification that the application has passed browser, device, or field testing. The service worker and manifest are separate deployment files and must be checked alongside this release.

## Changes in V1r

- Survey UTM zone appears on a separate, smaller line.
- Horizontal coordinates use compact labels such as `E455253m N3892110m ±2.1m`.
- Non-home subtitles show `project: <name>` and `user: <name>` on separate lines.
- Tracking initializes off.
- Opening the map fits the active project's observation extent when usable coordinates exist.
- A Tracks Off / Tracks On button toggles small bright orange track points; display initializes off.
- The Relocate MN label is positioned at CSS `top: 33px`.

## Deployment

### Files

Preserve the following relative paths:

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

Include any additional files required by your particular MapLibre distribution. Use compatible, locally hosted JSZip and MapLibre distributions.

Serve the folder over **HTTPS**, or localhost for development. Opening `index.html` directly with a `file://` URL is not a supported deployment: service workers, module loading, and device location can fail.

The HTML registers `./sw.js` and links `manifest.webmanifest`. The manifest should reference the three PNG icons above, with `maskable-512.png` declared as a maskable icon. Confirm that actual image dimensions match their declarations.

### First launch

1. Open the hosted application while online.
2. Grant precise location access when prompted.
3. Confirm the map engine, imagery, icons, and export library load.
4. Check that the service worker installs and controls the page; reload if needed.
5. If supported, install through the browser's application installation menu.
6. Complete the acceptance checklist below before field use.

## Projects and usernames

On Home, choose an existing project and username or use the New project / New username options. Enter new names, then select **survey** to commit the selection.

The Home action grid is:

| | |
| --- | --- |
| survey | delete project |
| export data | import project |

The built-in `miscellaneous` project cannot be deleted and does not permit tracking. Observations can still be recorded there.

### Delete a project

Select the project and a username, press **delete project**, and confirm the dialog. The implementation attempts to remove the project's records, associated photos, track points, metadata, and project-list entry, then selects a remaining project.

**Deletion is destructive and has no undo. Export and verify a backup first.** Cleanup spans localStorage and IndexedDB; it is not one atomic transaction, and some storage failures are not surfaced reliably. Verify the result with a disposable project before relying on this workflow.

## Navigation

The persistent bottom navigation order is:

```text
home <-> survey <-> records <-> map <-> relocate <-> settings
```

Horizontal swipes also navigate this order. Swipes inside the map are reserved for map interaction, and active dialogs and the photo viewer suppress page-navigation swipes. From record detail, a right swipe returns to Records.

Every non-home page displays the current project and username on separate subtitle lines.

## Recording observations

1. Select the appropriate project and username.
2. Wait for a fresh real location fix.
3. Tap an observation type:
   - lithic
   - ceramic
   - faunal
   - metal
   - groundstone
   - tar
   - feature
   - other
4. If reported horizontal accuracy is greater than 5 meters, confirm or cancel the low-accuracy dialog.
5. Open Records to add notes and photos.

Fixes older than 10 seconds are blocked for observation capture. Simulated demo positions are also blocked. Missing accuracy does not itself trigger the greater-than-5-meter confirmation.

### Survey position readout

With UTM selected, the readout has this general structure:

```text
UTM Zone 13N
E455253m N3892110m ±2.1m
elevation: 1584.2 m (ellipsoid height)
```

The browser supplies location and accuracy values; these are not a guarantee of survey-grade precision. Horizontal accuracy and elevation accuracy are different quantities. Ellipsoid height is not an orthometric or mean-sea-level elevation.

**Known units issue:** V1r rounds UTM easting/northing values in meters but appends the selected unit label without converting those values. Selecting Feet therefore produces incorrectly labeled horizontal UTM values. Use **Meters** for UTM work until corrected. Error and elevation values in the Survey readout do undergo display-unit conversion. Stored UTM and exported metric fields remain metric.

## Records, notes, and photos

Records are scoped to the active project. Search, type, and local-date filters narrow the list. Open a record to inspect coordinates, edit and save notes, attach photos, relocate it, or delete it.

Photo thumbnails open a full-screen viewer with previous/next controls and swipe navigation. Photo capture or file selection depends on browser and device behavior.

The application attempts to reduce larger photos to a maximum dimension of 1600 pixels using JPEG quality 0.85 when that produces a smaller file. Smaller originals may be retained.

**Photo caveats:**

- Compressed bytes can be JPEG while the filename retains the original extension.
- Compression may discard original metadata; retain originals separately when scientifically important.
- The fallback photo path has display/error-handling limitations. Test attachment, reload, viewing, and export on each target browser.

Deleting a record prompts for confirmation and attempts to remove its associated photos. Export first; there is no undo.

## Time and date

New observations store both:

| Field | Meaning | Example |
| --- | --- | --- |
| `date.time` | UTC ISO 8601 timestamp | `2026-12-06T20:23:10.000Z` |
| `date.time.local` | Device-local ISO 8601 timestamp with UTC offset | `2026-12-06T14:23:10-06:00` |

Records and record detail display local time. Map popups also use the local-time display helper. Both timestamps are exported in `records.csv`.

Local time follows the device's configured timezone, not a geographic timezone lookup. Set the device clock and timezone correctly before surveying. For legacy records without `date.time.local`, the app derives a local display from UTC using the viewing device's timezone; this does not recover the original capture offset. Track and photo timestamps are UTC.

## Survey tracking

Tracking initializes **off** when the application loads. On Survey, press **tracking off** to start recording; press **tracking** to stop.

- The timer attempts to log a position every 5 seconds.
- Logging requires an active non-miscellaneous project and a fresh position.
- Tracks include project, username, UTC time, position, elevation, accuracy, and position source.
- While tracking is active, the app requests a screen wake lock if supported.

Tracking state persists in memory while navigating; returning to Survey does not necessarily reset an already active session to off. It is not stored as an enabled preference across reloads.

**Background tracking is not guaranteed.** A screen wake lock does not grant background location execution. Operating systems and browsers may suspend timers or location updates when the app is hidden, the phone locks, or power-saving settings intervene. Keep the app visible and test actual field behavior.

Tracking does not exclude demo positions in the same way observation capture does. Do not mix demo tracks with research data.

## Maps

### Basemaps

The map uses locally hosted MapLibre with remotely fetched raster tiles:

- OpenTopoMap hiking/topographic map
- Esri World Imagery satellite imagery

The basemap button switches between the two. Attribution is displayed through MapLibre; retain it and follow each provider's usage and caching conditions.

### Default extent

On initial map load and subsequent entry to the map:

- One usable observation: center on it at zoom 16.
- Multiple usable observations: fit their bounds with 48-pixel padding and maximum zoom 18.
- No usable observations: use the current position at zoom 15.2 when available.

Initial map construction without a location uses the built-in Poverty Point vicinity at zoom 14. On an already-created map with no observations and no current position, the fitting helper leaves the existing view unchanged; it does not explicitly restore that default.

The Center control flies to the current position. Observation markers open popups with a View record action.

### Show survey tracks

Press **Tracks Off** to show the active project's stored track points as orange dots (`#FF7A00`, radius 4.5 pixels). Press **Tracks On** to hide them.

Track visibility initializes off, remains in memory during navigation, and resets on reload. The implementation restores the track layer after a basemap switch and attempts live updates while the map is visible. This control changes display only; it does not start or stop tracking or delete track data.

## Relocate and compass

Choose **relocate** from a record detail page to target that observation. With no selected observation, the app uses its built-in Poverty Point target.

The page reports:

- Target ID, type, and notes
- Target and current horizontal accuracy
- Distance and true-north bearing to the target
- Heading status and a target pointer
- TN and MN labels on separate radial tracks
- App-open latitude, longitude, and horizontal accuracy
- Declination, source, and local determination date

TN uses a 12-pixel label at `top: 20px`; MN uses an 11-pixel label at `top: 33px`.

The first received position is used for a NOAA declination request. A failed request falls back to a cached value; otherwise the app reports `NA` and `declination could not be determined.` A cached result is not validated against the current location or age. If the cached determination date is absent, the current code substitutes today's local date, which is not evidence of the original determination date.

**Compass limitation:** V1r subtracts the raw heading from a true bearing and offsets the MN track by negative declination. It does not consistently reconcile magnetic versus true heading references across device APIs. TN, MN, and target alignment therefore require independent verification and should not be treated as calibrated navigation instruments. Sensor availability, permissions, tilt, and interference also affect behavior. Use a trusted compass or navigation device as needed.

## Settings

Settings provide UTM versus latitude/longitude display and Meters versus Feet. Save changes with **save settings**.

These are presentation preferences, not changes to the underlying metric export fields. Record detail contains fixed metric formatting in places. See the UTM Feet labeling limitation above.

## Export and backup

Use **export data** on Home, Survey, or Records. JSZip must be available locally.

The download is named `<project>_export.zip`, with unsafe filename characters replaced by underscores. It contains:

```text
records.csv
photos.csv
tracking.csv
projectMetadata.txt
<project>.point
photos/
  ...photo files...
```

The `.point` file is itself a ZIP archive containing `project.json` and project photo files. The outer export duplicates photos so both tabular workflows and native re-import are supported.

### CSV fields

**records.csv**

```text
record.id,project,username,type,latitude,longitude,UTM.zone,UTM.east,UTM.north,ellipsoidHt,error.m,positionSource,date.time,date.time.local,notes
```

**photos.csv**

```text
photo.id,record.id,photo.file,date.time,notes
```

**tracking.csv**

```text
time.utc,latitude,longitude,ellipsoidHt,error.m,positionSource
```

The export is scoped to the selected project. Latitude/longitude are decimal degrees; UTM coordinates, `ellipsoidHt`, and `error.m` are metric. Missing numeric values can appear as `NA` or empty fields.

Export regularly, copy backups off the device, and open the archive to verify record counts, timestamps, and photo readability. A success toast alone is not proof that the browser completed a download.

## Import

Use **import project** to choose a native `.point` bundle or the outer export ZIP containing one. The importer also accepts a compatible legacy JSON manifest.

The importer merges records by `record.id` and tracks by project plus UTC timestamp, restores photos, retains existing local project metadata when present, and selects the imported project.

Import is not atomic: a failure can leave some data imported. Record ID collisions can skip incoming observations, and photo ID collisions can replace existing photo entries. Import only trusted bundles and back up existing data first. Test a round trip on a disposable project.

## Storage and data safety

The app stores records, tracks, identity lists, preferences, and metadata in browser `localStorage`, chiefly under `point.*.v4` keys. Photos normally use IndexedDB database `PointDB_v1`, version 2, with a localStorage fallback.

Data is local to the browser profile and origin. It is not automatically synchronized to a server or shared across devices. Clearing site data, private browsing, browser eviction, a changed origin, or loss of the device can remove access to stored work.

**Upgrade warning:** The IndexedDB upgrade handler deletes an existing photo store before recreating it. Upgrading an older database to version 2 can therefore discard existing photos. Export and verify backups before upgrades.

Storage writes and deletion steps do not all check failure results. Available browser quota, especially for photos and tracks, must be tested. Browser storage is not a substitute for independent backups.

## Offline operation and updates

Offline behavior depends on the deployed `sw.js`, not solely on `index.html`.

The companion worker previously generated for this project is intended to cache the app shell and viewed OpenTopoMap/Esri tiles, using cache-first tile delivery and age-triggered background refresh. Its intended configuration includes a seven-day refresh threshold and a 1,200-tile limit per provider. Verify the actual deployed worker and its paths; this README does not certify its implementation.

- Only cached geographic areas and zoom levels can be available offline.
- Cached tiles can be evicted; there is no guarantee of permanent coverage.
- An installed app is not automatically a fully offline app.
- Declination live lookup needs a network; its cache is separate from map tiles.
- This HTML includes no bulk offline-area download feature.
- Respect provider policies; do not infer permission for bulk downloading from technical caching support.

The previously generated manifest description names V1q, and the worker's app-cache version also names V1q. Review those companion files for V1r deployment. Change cache version identifiers when updating cache-first assets, and test update activation without risking active field data. Do not clear site storage as a routine update step.

## Demo mode

Append `?demo` to the page URL to enable simulated positions and heading. Real positions can supersede the simulated position stream.

Observation capture rejects simulated positions. Tracks can still capture them when tracking is enabled. Demo mode is therefore not a complete isolation environment: use a disposable project or separate browser profile.

## Pre-field acceptance checklist

Run these checks on each target browser and device with disposable data:

- [ ] Application and every local dependency load over HTTPS without console errors.
- [ ] Manifest and all three icons load; service worker installs and controls the page.
- [ ] Project and username selection persist after reload.
- [ ] Non-home subtitles have the correct two-line formatting.
- [ ] Tracking starts off after reload and remains disabled for miscellaneous.
- [ ] Real location recording works; stale fixes and low-accuracy confirmation behave as expected.
- [ ] UTM zone, coordinate values, error suffix, and elevation are checked in Meters.
- [ ] UTC and local timestamps represent the same instant in the exported CSV.
- [ ] Notes and photos survive reload, display correctly, and export readably.
- [ ] Map extent works for zero, one, and multiple observations, including after project changes.
- [ ] Track display starts off, toggles correctly, filters by project, and survives a basemap switch.
- [ ] Actual track sampling and screen-wake behavior are tested over a realistic field interval.
- [ ] Compass references are independently checked; unresolved alignment limitations are understood.
- [ ] Viewed map areas render after switching offline and reloading.
- [ ] Export ZIP contents and native import round trip are verified.
- [ ] Cancel and confirm paths for record and project deletion are tested without affecting another project.
- [ ] Backups have been copied off the field device before any upgrade or deployment change.

## Troubleshooting

| Symptom | Checks |
| --- | --- |
| Location unavailable | HTTPS, browser and OS permissions, precise-location settings, open sky |
| Map engine unavailable | Local MapLibre module/CSS paths, module dependencies, MIME type, console errors |
| Blank basemap | Network, cached coverage and zoom, tile provider availability, worker control |
| Tracks absent | Correct project, stored track points, Tracks On state, style finished loading |
| Export/import unavailable | `jszip.min.js` loaded and compatible; browser download permissions |
| Photos missing | Same origin/profile, IndexedDB availability, storage quota, prior database upgrades |
| Old interface after update | Waiting worker, old cache version, open Point tabs; export before maintenance |
| Incorrect compass direction | Heading reference mismatch, sensor permission, calibration/interference; verify independently |

## Credits and third-party services

- Forager Archaeology Lab
- MapLibre GL JS
- JSZip
- OpenTopoMap; OpenStreetMap contributors; SRTM
- Esri World Imagery and its credited imagery providers
- NOAA geomagnetic declination service

Retain applicable attribution and comply with third-party licenses and service terms. No application software license is established by this README.
