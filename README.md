# Point V1m PWA

**Point** is an offline-capable progressive web app for open archaeology siteless survey. It records artifact/object observations, GNSS coordinates, photos, tracking data, project metadata, and supports project export/import through ZIP and `.point` packages.

Version: **V1m**  
Lab: **Forager Archaeology Lab**  
Website: <https://www.foragerarchaeology.org>

---

## What Is New in V1m

V1m builds on the V1l baseline and adds the following changes:

1. **Map page**
   - Adds a nearly full-screen map page.
   - Uses the open-source **MapLibre GL JS** web mapping engine.
   - Defaults to the user’s current location when GNSS is available.
   - Uses a zoom level intended to show approximately 1 square kilometer.
   - Defaults to a Hiking/OpenTopoMap basemap.
   - Provides a Satellite basemap option using Esri World Imagery.
   - Displays recorded project objects on the map using the same symbology as the Survey page buttons.
   - Updates map markers when records are added and when the map page is opened.
   - Lets users tap/click a map marker and open the corresponding record detail page.
   - Includes a live user-location marker.
   - Remains usable without background tiles if the basemap is unavailable, as long as MapLibre files are available locally.

2. **Navigation updates**
   - Adds `map` to the global navigation menu.
   - Adds a sticky `map` button on the Records page above the `export data` button.

3. **Survey icon cleanup**
   - Removes the dark circles behind each icon on the Survey page.

4. **Home page layout**
   - Arranges the four main Home page buttons in a 2x2 grid:
     - survey
     - records
     - import project
     - settings

5. **Offline dependency patch**
   - V1m now references local MapLibre files:
     - `maplibre-gl.js`
     - `maplibre-gl.css`
   - The app shows a clear toast warning if the local MapLibre JavaScript file is unavailable.

---

## Required Files

A complete V1m deployment folder should include:

```text
index.html
README.md
manifest.webmanifest
sw.js
jszip.min.js
maplibre-gl.js
maplibre-gl.css
WMPcompass.png
fal_logo.png
icons/
  icon-192.png
  icon-512.png
  maskable-512.png
```

### Important

For true offline operation, the following files must be stored locally beside `index.html`:

```text
jszip.min.js
maplibre-gl.js
maplibre-gl.css
```

Do not rely on CDN-hosted scripts for field deployment.

---

## Local MapLibre Dependency

The V1m `index.html` expects local MapLibre files:

```html
<link rel="stylesheet" href="maplibre-gl.css" />
<script src="maplibre-gl.js"></script>
```

If `maplibre-gl.js` is missing, the Map page will not initialize and the app will display a toast message:

```text
Map engine unavailable. Check local maplibre-gl.js file.
```

The rest of the app should continue to function.

---

## Basemap Behavior

V1m includes two online raster basemap options:

1. **Hiking / OpenTopoMap**
   - Default basemap.
   - Useful for pedestrian field survey and terrain context.

2. **Satellite / Esri World Imagery**
   - Optional basemap toggle.
   - Useful for aerial imagery context.

### Offline Map Behavior

The app can still display recorded project markers and the user-location marker without background map tiles, provided that `maplibre-gl.js` and `maplibre-gl.css` are locally available.

However, background basemap tiles from OpenTopoMap and Esri require network access unless they were previously cached by the browser or a service worker tile-caching strategy has been added.

---

## Recommended Service Worker Update for V1m

The service worker should use a new V1m cache name so installed devices do not keep serving older V1l files.

Recommended cache name:

```javascript
const CACHE_NAME = "point-v1m-app-shell-v1";
```

The app shell cache list should include:

```javascript
const APP_SHELL = [
  "./",
  "./index.html",
  "./README.md",
  "./manifest.webmanifest",
  "./sw.js",
  "./jszip.min.js",
  "./maplibre-gl.js",
  "./maplibre-gl.css",
  "./WMPcompass.png",
  "./fal_logo.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/maskable-512.png"
];
```

Optional: add runtime caching for OpenTopoMap and Esri tile URLs if previously viewed tiles should remain available offline.

---

## Data Recorded

Point V1m records project observations with fields including:

- `record.id`
- project
- username
- type
- latitude
- longitude
- UTM zone
- UTM easting
- UTM northing
- ellipsoid height
- GNSS error in meters
- position source
- date/time
- notes

The app also supports:

- photo attachments
- tracking points
- project metadata
- local project import/export

---

## Survey Object Types and Symbology

The Survey page and Map page use matching colorblind-friendly symbol categories:

| Type | Shape | Color |
|---|---|---|
| lithic | triangle | yellow |
| ceramic | circle | orange |
| faunal | horizontal rectangle | sky blue |
| metal | vertical rectangle | white |
| groundstone | horizontal oval | bluish green |
| TAR / tar | diamond | reddish purple |
| feature | pentagon | vermilion |
| other | question mark | blue |

The V1m Survey page removes the dark circular backing behind these icons.

---

## Photo Storage

Photos are stored in browser IndexedDB when available, with a localStorage fallback.

V1m includes canvas-based image compression to reduce storage pressure:

- maximum dimension: approximately 1600 px
- JPEG quality: approximately 0.85

This helps reduce memory and storage issues during field recording.

---

## Exported Files

The `export data` workflow creates a project ZIP archive. The export typically includes:

```text
records.csv
photos.csv
tracking.csv
projectMetadata.txt
[project-name].point
photos/
```

The `.point` file is a ZIP-based native Point project package containing project records, tracks, metadata, and photo references/assets.

---

## Importing Projects

Use the **import project** button on the Home page to import a Point project package.

Supported import paths include:

- `.point` project bundle
- ZIP archive containing a `.point` package or `project.json`

Imported records are deduplicated by `record.id`.

---

## Installation / Deployment

### Local field deployment

1. Place all required files in the same folder structure.
2. Host the folder on HTTPS, localhost, or a local secure field server.
3. Open `index.html` in a browser.
4. Install the app as a PWA if desired.
5. Confirm GNSS permissions are allowed.
6. Confirm `maplibre-gl.js`, `maplibre-gl.css`, and `jszip.min.js` are available locally.

### Important browser requirements

GNSS/location access usually requires:

- HTTPS, or
- localhost, or
- a browser-approved secure context.

Opening the app as a raw `file://` URL may prevent geolocation and service worker functionality.

---

## Recommended Field Test Checklist

Before field use, test the following:

### Basic app shell

- [ ] Home page loads.
- [ ] Survey page loads.
- [ ] Records page loads.
- [ ] Map page loads.
- [ ] Settings page loads.
- [ ] Relocate page loads.

### Offline app shell

- [ ] Install the PWA.
- [ ] Open once online.
- [ ] Turn on airplane mode.
- [ ] Relaunch the app.
- [ ] Confirm app shell still loads.
- [ ] Confirm Map page opens even if background tiles are unavailable.

### Map

- [ ] Hiking basemap loads when online.
- [ ] Satellite basemap toggle works when online.
- [ ] User location appears.
- [ ] Recorded objects appear on the map.
- [ ] Marker symbology matches Survey buttons.
- [ ] Tapping a marker opens the corresponding record.
- [ ] Map markers remain visible without background tiles.

### Survey recording

- [ ] Each object type records correctly.
- [ ] GNSS error warning appears when accuracy is low.
- [ ] New records appear in Records.
- [ ] New records appear on Map.

### Photos

- [ ] Add photo to a record.
- [ ] Photo thumbnail appears.
- [ ] Photo opens in lightbox.
- [ ] Multiple photos can be swiped/viewed.

### Export/import

- [ ] Export project ZIP.
- [ ] Confirm CSV files are present.
- [ ] Confirm `.point` file is present.
- [ ] Confirm photos are present.
- [ ] Import project into a clean browser profile.
- [ ] Confirm records, photos, and map points restore.

---

## Known Limitations

1. **Basemap tiles are not fully offline by default**
   - The app can show records without background tiles.
   - Background maps require network access unless tile caching is added.

2. **MapLibre files must be local**
   - `maplibre-gl.js` and `maplibre-gl.css` must be present beside `index.html`.

3. **GNSS requires secure browser context**
   - Location may not work from `file://`.

4. **Browser storage limits vary**
   - Large photo sets can still exceed browser quota.
   - Export data regularly during fieldwork.

5. **Compass behavior varies by device**
   - Some phones require motion/orientation permission.
   - Some browsers do not expose reliable heading data.

---

## Versioning Notes

When moving from V1m to a later version, usually update:

```text
index.html
README.md
sw.js
```

Update `manifest.webmanifest` only if app metadata, colors, icon paths, name, description, shortcuts, start URL, or scope change.

Keep `jszip.min.js`, `maplibre-gl.js`, and `maplibre-gl.css` unchanged unless intentionally upgrading those dependencies.

---

## Credits

Point is developed for archaeological field survey workflows by the **Forager Archaeology Lab**.

Website: <https://www.foragerarchaeology.org>
