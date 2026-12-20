# Point V1u

**Open archaeology siteless survey**  
Forager Archaeology Lab

Point is a browser-based progressive web application (PWA) for archaeological field observations, photographs, GNSS positions, survey tracks, map review, and relocation of records.

## Documentation and validation status

This README describes the current V1u `index.html` and the accompanying service worker and manifest inspected in this workspace. Source inspection is not browser execution or field validation.

The previously reported extra closing brace after `checkPWAInstallationStatus()` is absent from the current file. This specific correction does **not** establish that the application is free of other syntax, runtime, or regression defects. No browser or device acceptance tests were performed for this README.

## Deployment

Serve the following directory over HTTPS. Localhost can be used for development; opening `index.html` directly as a file is not a supported deployment method for service workers.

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

- Supply the official JSZip library; export and import depend on it.
- Supply compatible MapLibre module and CSS files, plus any additional assets required by the chosen MapLibre build.
- The HTML registers `./sw.js` and references `manifest.webmanifest`.
- The manifest declares the standard 192- and 512-pixel icons and a separate 512-pixel maskable icon in `icons/`.
- Keep the deployment origin and path stable: browser data, installation identity, and service-worker scope depend on deployment location.
- Use correct server content types for JavaScript modules, JSON manifests, CSS, and PNG images.

## First use and installation

1. Open the HTTPS deployment while online.
2. Allow location access. Grant orientation/camera permissions when requested and appropriate.
3. Install through the browser's installation or Add to Home Screen interface, if offered. Menu wording varies by browser and operating system.
4. Allow the service worker to install, then reload so the page is controlled.
5. Select or create a project and username before beginning a survey.

### Installation-popup behavior and limits

Initialization calls `checkPWAInstallationStatus()`. Detection checks standalone, fullscreen, and minimal-ui display modes, Apple's `navigator.standalone`, an Android-app referrer, and `navigator.getInstalledRelatedApps()` when available.

The supplied manifest contains a self-referencing `related_applications` entry intended to support installed-web-app detection. Browser support and deployment-specific matching still require testing.

**Known limitations:**

- Unsupported APIs, failed queries, and empty results return `false`; unknown status is treated as not installed and may show the popup.
- The code accepts any nonempty related-app result instead of explicitly matching Point.
- Fullscreen/minimal-ui display and an Android-app referrer are not conclusive proof that Point is installed.
- A normal browser tab cannot universally determine whether a PWA is installed. The current implementation cannot guarantee “show only when definitely not installed” on every browser.

## Home checklist

The checklist appears directly in the home card, without an additional checklist sub-box:

**Checklist**

- Select a project and username to start survey.
- **Airplane mode** to maximize battery life.
- Keep **screen unlocked** and **Point visible** for proper tracking.
- **Export** data regularly.

Airplane mode removes network access and may affect device positioning behavior. Acquire a fix and test the actual field device before relying on offline GNSS.

## Field workflow

### Survey and records

Select a project and username, start Survey, and wait for a usable location fix. Review the reported position and accuracy before recording an observation. Use the record controls to enter notes and photographs, then save and verify the observation in Records.

The source defines a five-meter low-accuracy threshold and a ten-second maximum fix age. Accuracy indications are browser-provided estimates, not guarantees of survey-grade precision.

### Tracking

Enable tracking for the selected project. The source attempts to log a track point every five seconds, but only while tracking is active and a fresh position exists. Tracking is disabled for the `miscellaneous` project.

Keep Point visible and the screen unlocked. The application requests a screen wake lock when supported, but operating-system suspension, permission changes, battery management, or a lost position fix can interrupt tracking. This is not a guaranteed background tracking application.

### Maps and relocation

MapLibre provides Hiking/OpenTopoMap and Esri World Imagery basemaps. Review project records, optionally display survey tracks, and use Relocate to navigate toward a target record.

GNSS and heading depend on device sensors and permissions. Independently verify compass alignment, destination, coordinates, and units before navigation. A basemap is a reference, not a substitute for safe field navigation.

### Demo mode

Append `?demo` to the application URL to activate the demo flag and V1u demo badge. Demo code includes simulated position/heading behavior. Do not use demo output as real survey evidence; use disposable projects for demonstrations.

## Export and backup

With the desired project selected, choose Export. The generated `<project>_export.zip` contains:

- `records.csv`: project observations, including coordinates, accuracy, source, timestamps, and notes.
- `photos.csv`: photo identifiers, record links, filenames, timestamps, and notes.
- `tracking.csv`: project track positions and UTC timestamps.
- `projectMetadata.txt`: V1u application label, project name, device identifier, device make/model, and creation time.
- `<project>.point`: native ZIP-based project package containing `project.json` and photo files.
- `photos/`: exported photo files where available.

Exports are project-scoped. Copy backups off the device regularly, inspect their contents, and perform a restore test. A successful download alone does not prove that all expected photographs or records were saved.

Treat exported files as sensitive: they can contain precise archaeological locations, usernames, notes, photographs, and device metadata. Restrict access and follow applicable research and site-protection policies.

## Import

Choose **import project**, locate a `.point` file in the system file chooser, and select it. The input also accepts ZIP and JSON formats. The handler can read a native ZIP with `project.json`, an export ZIP containing a nested `.point`, or a compatible JSON manifest.

The button triggers a file input directly, without a camera-capture attribute. Extension/MIME filters are chooser hints: they do not force a particular Android document-picker interface. Confirm that Files/Browse exposes `.point` files on the target device.

Import merges data rather than providing a transactional replacement. Records are deduplicated by record ID, tracks by project/time, and photos are restored through the photo store. An error partway through import can leave partial changes. Back up first, import only trusted files, and verify record, track, and photo counts afterward. JSON without photo data cannot recreate missing image files.

## Offline caching

Offline behavior depends on the accompanying `sw.js`, not the HTML alone.

| Resource | Strategy in the supplied worker |
|---|---|
| Application navigation | Stale-while-revalidate using cached application HTML |
| Other same-origin assets | Cache-first |
| OpenTopoMap tiles | Cache-first; background refresh for tiles older than seven days |
| Esri World Imagery tiles | Same tile strategy |
| Other external requests, including NOAA declination requests | Not intercepted; require network |

Tile caches are separate for each provider, with a configured target limit of 1,200 tiles per provider and periodic trimming. Provider host variants share canonical cache keys. Tile cache names are independent of the app version so they can survive worker updates.

**Offline limitations:**

- Only successfully fetched and cached tiles are available. Each zoom level requires its own tiles; viewing an area at one zoom does not save all zoom levels.
- Tile requests must satisfy the worker's URL and response checks, including usable CORS responses. Provider behavior was not tested here.
- Required shell assets must all be available for service-worker installation to succeed. Missing optional assets only produce warnings.
- Browser eviction, storage pressure, user clearing, or private browsing can remove cached data.
- There is no guarantee of complete regional coverage or permanent offline storage.
- Check provider terms and licensing before any bulk downloading or offline-map deployment; this README does not establish permission.

Before fieldwork, view the intended area at needed zoom levels on both basemaps, then test a reload and map use in airplane mode.

## Local storage and upgrade precautions

Records, projects, usernames, settings, tracks, device identity, and project metadata use browser localStorage keys under `point.*.v4`. Photos primarily use IndexedDB database `PointDB_v1`, database version 2, store `photos`; fallback-photo handling is also present.

These storage identifiers are not application release labels and should not be renamed merely because the UI version changes.

**Photo upgrade risk:** the IndexedDB upgrade handler deletes an existing `photos` store before recreating it. An upgrade from an older database version can therefore discard photographs in that store. Export and verify backups before loading this release against an existing deployment.

Browser data is not a backup. Uninstalling, clearing site data, changing browser/origin, or exhausting storage can make data unavailable. Deletion operations should be treated as destructive; verify backups first. Do not infer that a displayed project or record proves its photos remain intact.

## Updates

Deploy compatible HTML, worker, manifest, libraries, and images together. The supplied app-shell cache is `point-app-v1u`. A newly installed worker normally waits until existing controlled windows close; the app does not request immediate activation through its optional message hook.

For updates, close all Point windows, reopen, reload as necessary, and verify the visible version and served assets. Cached HTML or a cache-first manifest can delay visible changes. For subsequent code updates, revise worker/cache versioning deliberately; do not assume an unchanged worker will replace every cached asset. Never clear site data as a routine update step without verified exports.

## Troubleshooting

- **Static page or unresponsive buttons:** inspect the browser console for JavaScript errors and missing libraries. The previously identified brace is corrected, but other defects have not been ruled out.
- **Installation prompt despite installation:** test an installed launch separately from a regular tab; review the detection limitations above.
- **No location or heading:** check HTTPS, browser/device permissions, location services, sensor support, and sky visibility.
- **No map:** verify the MapLibre files, provider connectivity, WebGL support, and console errors. An offline background does not demonstrate that tiles were cached.
- **Import chooser hides `.point`:** try Files/Browse or the device's document provider; verify extension handling on that browser.
- **Import/export unavailable:** verify that the official JSZip library loaded successfully.
- **Database upgrade blocked:** close other Point tabs/windows and reload after backing up.
- **Missing photos or storage errors:** stop collecting irreplaceable data, preserve available exports, and investigate quota/database state before deleting anything.

## Pre-field acceptance checklist

Record device, OS, browser, install mode, deployment URL, date, and result for each test. Use a disposable project first.

- [ ] App starts with no console errors; title and badges identify V1u.
- [ ] Home checklist wording, bold emphasis, and unboxed presentation are correct.
- [ ] Installation popup behavior is checked before installation, after installation in a tab, and in an installed launch.
- [ ] Project and username selection persist after reload.
- [ ] Real GNSS, accuracy warnings, coordinate formats, and unit displays are independently checked.
- [ ] Create, edit, review, and delete a test record; attach and reopen photographs.
- [ ] Tracking produces expected points while visible; interruptions are tested and understood.
- [ ] Relocation heading and distance are compared with an independent reference.
- [ ] Export contains expected CSVs, metadata, native package, and readable photos.
- [ ] `.point` and export ZIP imports restore expected records, tracks, and photos.
- [ ] Canceling import leaves the project unchanged; selecting the same file again works.
- [ ] Both basemaps reload offline at the field area's required zoom levels.
- [ ] Reload/restart preserves observations and photos, and backups are stored off-device.
- [ ] Existing-install photo upgrades are tested only after verified backups.

## V1u change summary

- Added initialization-time installation detection and conditional local-install popup.
- Revised the four home checklist bullets and removed the checklist sub-box styling.
- Updated the import input to accept `.point` and compatible archive/JSON files.
- Updated application version labels to V1u.
- Current source no longer contains the extra closing brace reported after `checkPWAInstallationStatus()`.

No application files were changed while preparing this README. An exhaustive V1t-to-V1u regression comparison and real-device validation remain outstanding.
