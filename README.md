# Point V1n

**Point** is an offline-first, browser-based archaeology siteless survey app developed for rapid field recording of surface observations, photos, tracks, relocation targets, and project exports.

Version: **V1n**  
Organization: **Forager Archaeology Lab**  
App subtitle: **Open archaeology siteless survey**

---

## Overview

Point V1n is a Progressive Web App (PWA) designed for mobile field use. It records archaeological observations with GNSS location, artifact class, notes, photos, and project metadata. It also includes project import/export tools and a map page using modern **MapLibre GL JS ES module** deployment.

Core capabilities include:

- Project and username selection
- Survey recording by artifact/object type
- GNSS capture with WGS84 latitude/longitude, UTM coordinates, ellipsoid height, and accuracy
- Optional tracking for non-miscellaneous projects
- Multi-photo attachment per record
- Records review, filtering, notes editing, and photo lightbox viewing
- Relocation compass using a projectile-point pointer graphic
- Map page with project records shown using the same symbology as the Survey page
- Project export as CSV, photos, metadata, tracking, and native `.point` project bundle
- Project import from `.point` or exported `.zip` files
- Offline-first app shell through service worker caching

---

## Recommended GitHub Pages File Structure

For V1n, MapLibre files should be placed in a sub-directory named **`mapLibre`**.

```text
Point-V1n/
├── index.html
├── README.md
├── manifest.webmanifest
├── sw.js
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

The V1n `index.html` expects MapLibre at:

```html
<link rel="stylesheet" href="mapLibre/maplibre-gl.css" />
```

and dynamically imports:

```javascript
import("./mapLibre/maplibre-gl.mjs")
```

Do not place the modern MapLibre file at the repository root unless you also update the paths in `index.html` and `sw.js`.

---

## Required Files

### App files

| File | Purpose |
|---|---|
| `index.html` | Main Point V1n app file |
| `manifest.webmanifest` | PWA install metadata |
| `sw.js` | Service worker for offline app-shell caching |
| `README.md` | Project documentation |
| `jszip.min.js` | Required for project export/import ZIP handling |

### Image/icon assets

| File | Purpose |
|---|---|
| `WMPcompass.png` | Projectile-point logo and relocation pointer graphic |
| `fal_logo.png` | Forager Archaeology Lab logo shown on the home page |
| `icons/icon-192.png` | PWA icon |
| `icons/icon-512.png` | PWA icon |
| `icons/maskable-512.png` | Maskable PWA icon |

### MapLibre files

| File | Purpose |
|---|---|
| `mapLibre/maplibre-gl.mjs` | Modern MapLibre GL JS ES module engine |
| `mapLibre/maplibre-gl.css` | Matching MapLibre stylesheet |

Use the official files from the same MapLibre GL JS release.

---

## MapLibre GL JS Notes for V1n

Point V1n uses the modern MapLibre GL JS ES module deployment pattern. Current MapLibre versions no longer rely on the older legacy UMD pattern:

```html
<script src="maplibre-gl.js"></script>
```

Instead, V1n loads MapLibre asynchronously as an ES module:

```javascript
const mod = await import("./mapLibre/maplibre-gl.mjs");
window.maplibregl = mod.default || mod;
```

The app then uses `window.maplibregl` internally so the existing Point map code can continue to work without major changes.

### Important

Modern MapLibre distributions may include additional module chunks or support files depending on the release. If the official MapLibre release you download includes more than:

```text
maplibre-gl.mjs
maplibre-gl.css
```

copy the additional required `dist/` files into the same `mapLibre/` directory and include them in your service worker cache list.

Do **not** rename internal MapLibre module chunks unless you know the import paths have also been rewritten.

---

## Recommended MapLibre Update Workflow

1. Choose a specific MapLibre GL JS release.
2. Download the official distribution files from the release package.
3. Copy the required files into:

```text
mapLibre/
```

4. Confirm that `index.html` references:

```text
mapLibre/maplibre-gl.css
./mapLibre/maplibre-gl.mjs
```

5. Update `sw.js` to cache the MapLibre files.
6. Bump the service worker cache name.
7. Test online.
8. Install the PWA.
9. Test offline.

---

## Service Worker Notes

The service worker should cache the main app shell and local dependencies.

At minimum, `sw.js` should include entries like:

```javascript
"./index.html",
"./manifest.webmanifest",
"./jszip.min.js",
"./WMPcompass.png",
"./fal_logo.png",
"./icons/icon-192.png",
"./icons/icon-512.png",
"./icons/maskable-512.png",
"./mapLibre/maplibre-gl.mjs",
"./mapLibre/maplibre-gl.css"
```

If your MapLibre version ships additional `.mjs`, worker, or asset files, add those paths too.

After changing cached files, increment the cache name in `sw.js`, for example:

```javascript
const CACHE_NAME = "point-v1n-app-shell-v2";
```

Otherwise, browsers may continue serving stale cached files.

---

## Offline Behavior

Point V1n is designed to remain usable offline after installation and initial caching.

Offline-capable features include:

- Opening the app shell
- Creating records if the browser/device provides location data
- Saving records locally
- Saving notes
- Saving photos to IndexedDB when supported
- Reviewing existing records
- Exporting project data
- Using the relocation tool
- Viewing the map page with locally stored project points

### Basemap caveat

The app can load offline, and the MapLibre engine can run offline if its files are locally cached. However, online basemap tiles are separate from the MapLibre engine.

The default map styles use online tile sources for:

- Hiking/OpenTopoMap tiles
- Satellite imagery tiles

Previously viewed tiles may be available from browser or service-worker cache depending on configuration, but new areas that were never loaded online will not automatically have basemap imagery offline.

Field users should assume:

> Point V1n works offline after installation, but basemap imagery is only available offline for areas that have been cached or otherwise packaged in advance.

---

## Deployment on GitHub Pages

1. Create or open the GitHub repository.
2. Place files in the recommended structure shown above.
3. Commit all files.
4. Enable GitHub Pages from the repository settings.
5. Serve from the desired branch and folder, usually:

```text
main / root
```

6. Visit the GitHub Pages URL on a mobile browser.
7. Allow location access.
8. Install the app to the home screen if desired.
9. Test online and offline.

GitHub Pages serves over HTTPS, which is required for:

- Geolocation
- Service workers
- PWA installation
- ES module imports

---

## Data Storage

Point V1n stores application data locally in the browser.

Primary storage mechanisms:

- `localStorage` for project lists, settings, records, metadata, and tracks
- `IndexedDB` for photo storage
- Service worker cache for app-shell files

Because data is local to the device/browser, users should export project data regularly.

---

## Exported Project Data

Point V1n exports a project ZIP archive containing:

```text
records.csv
photos.csv
tracking.csv
projectMetadata.txt
[project-name].point
photos/
```

### `records.csv`

Contains survey observations for the active project.

### `photos.csv`

Contains photo metadata linked to record IDs.

### `tracking.csv`

Contains tracking points for the active project when tracking is enabled.

Tracking is disabled for the miscellaneous project.

### `projectMetadata.txt`

Begins with:

```text
Point: Open archaeology siteless survey App V1n
Forager Archaeology Lab
```

Then records:

- Project name
- Device identifier
- Device make/model
- UTC creation date

### Native `.point` project file

The `.point` file is a ZIP-based project bundle intended for transferring a project between devices. It includes project records, metadata, tracking points, and associated photos.

---

## Project Import

The home page includes an **import project** button.

Supported import types:

- `.point` native project bundles
- Point export `.zip` files containing a nested `.point` bundle

Import behavior:

- Adds the imported project to the project list
- Merges records without duplicating existing record IDs
- Merges tracking points
- Restores photos when present in the bundle
- Selects the imported project after import

---

## Survey Symbology

The Survey page and Map page use matching object symbology:

| Type | Shape | Color family |
|---|---|---|
| lithic | triangle | yellow |
| ceramic | circle | orange |
| faunal | horizontal rectangle | blue |
| metal | vertical rectangle | white |
| groundstone | horizontal oval | green |
| tar | diamond | purple |
| feature | pentagon | vermilion/orange-red |
| other | question mark | blue |

The palette is intended to be high-contrast and relatively colorblind-friendly for outdoor field screens.

---

## Relocation Tool

The Relocation page uses `WMPcompass.png` as the pointer graphic. The pointer rotates toward the target bearing. The `N` label rotates with the compass orientation while `AHEAD` remains fixed at the top of the tool.

Relocation displays:

- Target record ID
- Object type
- Target GNSS error
- Current GNSS error
- Distance to target
- Bearing to target
- Heading status

---

## Development Notes

When modifying Point V1n:

- Preserve existing `localStorage` keys unless intentionally migrating data.
- Preserve IndexedDB photo schema unless a migration is implemented.
- Keep MapLibre files in `mapLibre/` unless paths are updated everywhere.
- Update service worker cache paths after adding or moving files.
- Bump the service worker cache name after any cached asset changes.
- Test on a real mobile device with location access.
- Test after installing as a PWA.
- Test in airplane mode before field deployment.

---

## Troubleshooting

### Map does not load

Check that these files exist exactly at:

```text
mapLibre/maplibre-gl.mjs
mapLibre/maplibre-gl.css
```

Also check the browser console for ES module import errors.

### Map engine unavailable toast appears

Likely causes:

- `maplibre-gl.mjs` is missing
- file path capitalization does not match exactly
- GitHub Pages did not deploy the file
- service worker is serving stale cached files
- additional MapLibre module chunks are missing

Try:

1. Confirm file names and capitalization.
2. Hard refresh the browser.
3. Unregister the old service worker.
4. Bump the service worker cache name.
5. Reinstall/reload the PWA.

### App works online but not offline

Check `sw.js` and confirm all required files are included in the cache list.

### New MapLibre version fails

Copy all required files from the MapLibre release `dist/` folder, not only `maplibre-gl.mjs` and `maplibre-gl.css`, if that release includes additional chunks.

---

## Field Use Recommendation

Before fieldwork:

1. Open the app online.
2. Allow location access.
3. Confirm GNSS is working.
4. Open the map page.
5. Pan/zoom over the expected field area if relying on cached online tiles.
6. Create a test record.
7. Attach more than one photo to the test record.
8. Export the test project.
9. Turn on airplane mode.
10. Reopen the app and verify survey, records, map, and export behavior.

---

## License and Attribution

Point V1n uses MapLibre GL JS for web mapping. Follow the MapLibre GL JS license and attribution requirements for the specific version included in `mapLibre/`.

Basemap attribution should be preserved for any online map tiles used by the app.

---

## Maintainer Notes

For reproducible field deployments, record the exact MapLibre GL JS version used in each Point release. For example:

```text
Point V1n tested with MapLibre GL JS v[insert version here]
```

Replace `[insert version here]` with the specific MapLibre version you download and deploy.
