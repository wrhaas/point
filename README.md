# Point V1l PWA

**Point: Open archaeology siteless survey App V1l**  
**Forager Archaeology Lab**  
<https://www.foragerarchaeology.org>

Point V1l is a mobile-first progressive web app (PWA) for open archaeology siteless survey. It records geolocated field observations, photos, tracking data, and relocation targets directly in the browser with offline-capable storage and export.

---

## 1. Package Contents

A complete V1l deployment folder should include:

```text
index.html
README.md
manifest.webmanifest
sw.js
jszip.min.js
WMPcompass.png
fal_logo.png
icons/
  icon-192.png
  icon-512.png
  maskable-512.png
```

### Required assets

| File | Purpose |
|---|---|
| `index.html` | Main Point V1l PWA application |
| `manifest.webmanifest` | PWA install metadata and icon declarations |
| `sw.js` | Service worker for offline app-shell caching |
| `jszip.min.js` | Local offline ZIP dependency for project export/import |
| `WMPcompass.png` | Projectile point graphic used for app branding and relocate pointer |
| `fal_logo.png` | Forager Archaeology Lab logo on home screen |
| `icons/icon-192.png` | 192×192 PWA icon |
| `icons/icon-512.png` | 512×512 PWA icon |
| `icons/maskable-512.png` | Maskable PWA icon |

---

## 2. Deployment Requirements

Point uses browser geolocation, device orientation, service workers, IndexedDB, and camera/file capture. For full functionality, deploy it from a secure origin.

Recommended deployment options:

- `https://` web hosting
- `localhost` for development testing
- static hosting such as GitHub Pages, Netlify, institutional web hosting, or similar HTTPS-capable platforms

Do **not** expect full GNSS, camera, service worker, or install behavior from a plain `file://` launch.

---

## 3. Core Workflow

### Home page

1. Select or create a **Project**.
2. Select or create a **Username**.
3. Tap **survey** to begin recording observations.
4. Tap **records** to review saved observations.
5. Tap **import project** to import a native `.point` project package or compatible exported ZIP containing a `.point` package.
6. Tap **settings** to adjust coordinate display format and units.

The home page displays the subtitle:

```text
Open archaeology siteless survey
```

The Forager Archaeology Lab logo and text link both open:

```text
https://www.foragerarchaeology.org
```

in a new browser page/tab.

---

## 4. Survey Page

The Survey page is optimized for field recording.

### Subtitle

The Survey page subtitle displays the active project and username:

```text
<Project Name> — <Username>
```

Example:

```text
miscellaneous — wrh
```

### Artifact buttons

V1l adds high-visibility, colorblind-conscious icons to the artifact buttons:

| Button | Icon | Color |
|---|---|---|
| `lithic` | Triangle | Bright amber/yellow |
| `ceramic` | Circle | Vivid orange |
| `faunal` | Horizontal rectangle | Sky blue |
| `metal` | Vertical rectangle | Light steel/silver |
| `groundstone` | Horizontal oval | Mint/teal |
| `tar` | Diamond | Plum/purple |
| `feature` | Pentagon | Spring green |
| `other` | Question mark | Salmon red |

Tapping an artifact button saves a point using the current GNSS position, active project, active username, artifact type, WGS84 latitude/longitude, UTM coordinates, ellipsoid height, error estimate, timestamp, and blank notes field.

---

## 5. Geolocation Display

The Survey page displays geolocation information in a compact, outdoor-readable format.

### UTM mode

When **Position format** is set to `UTM coordinates`, the Survey page displays coordinates with no spaces between prefixes, values, and units:

```text
UTM 15N: E451240m, N3612450m +/- 1.2m
```

The easting and northing text is enlarged and uses the same color as the GNSS quality state:

- Green = good accuracy
- Yellow = moderate accuracy
- Red = poor or stale accuracy

### Polar grid mode

When **Position format** is set to `Polar grid`, the Survey page displays WGS84 latitude and longitude values in decimal degrees to six decimal places, using hemisphere prefixes:

```text
N32.636351°, W91.403491° +/- 1.2m
```

This setting only changes the on-screen display. It does **not** alter stored coordinate values or CSV export precision.

### Source line

The Survey page does **not** display the geolocation `Source:` line in V1l.

---

## 6. Tracking Behavior

Point supports background breadcrumb tracking for active survey projects.

Tracking records include:

- Project
- Username
- UTC timestamp
- Latitude
- Longitude
- Ellipsoid height
- GNSS error
- Position source

### Miscellaneous project safeguard

When the active project is:

```text
miscellaneous
```

tracking is disabled. The tracking button is solid red, does not blink, and displays:

```text
tracking disabled for miscellaneous project
```

This prevents unintended background tracking during default/test sessions.

---

## 7. Records Page

The Records page provides searchable/filterable access to saved observations.

Features include:

- Search by record ID, type, username, notes, coordinates, date/time, and related fields
- Filter by artifact type
- Filter by date
- Photo count display for each record
- Sticky **export data** button

Tapping a record opens the Record Detail page.

---

## 8. Record Detail Page

The Record Detail page displays:

- Record ID
- Project
- Username
- Date/time
- Latitude
- Longitude
- UTM zone/easting/northing
- Ellipsoid height
- GNSS error
- Position source
- Editable notes
- Photo grid

Sticky buttons at the bottom provide quick access to:

- `add photo`
- `relocate`

---

## 9. Photo Capture and Viewing

V1l supports multiple photos per record.

### Add photos

1. Open a record.
2. Tap **add photo**.
3. Capture or select an image.
4. The photo is attached to the active record.
5. The photo grid and photo count update after save.

Photos are named sequentially per record, for example:

```text
photos/20261130124530123_01.jpg
photos/20261130124530123_02.jpg
photos/20261130124530123_03.jpg
```

### Photo storage

Photos are stored primarily in IndexedDB with a localStorage base64 fallback for improved browser resilience.

### Photo viewer

Tapping a photo thumbnail opens the full-screen lightbox viewer.

Viewer controls:

- Tap **prev** / **next** to move through photos
- Swipe left/right to move through photos on touch devices
- Tap **close** to return to the record

---

## 10. Relocate Tool

The Relocate page guides the user back to a saved record or default target.

### Default target

If no saved record is selected, the default relocation target is:

```text
Record ID: Poverty Point
Type: forager mound site, 3500 BP
Latitude: 32.63635086180879
Longitude: -91.40349117418926
Datum: WGS84
```

### Relocate display

The Relocate page displays:

- Record ID
- Type
- Target GNSS error
- Current GNSS error
- Compass/pointer graphic
- Distance to target
- Bearing to target relative to true north
- Current heading of the top of the phone
- Pointer guidance text

Bearing line format:

```text
Bearing to target: 123° TN
```

Heading text:

```text
current heading (top of phone): 87°
Pointer points directly to target.
```

The projectile point pointer uses `WMPcompass.png`.

---

## 11. Exporting Data

Tap **export data** from the Survey or Records workflow to generate a project export ZIP.

The ZIP contains:

```text
records.csv
photos.csv
tracking.csv
projectMetadata.txt
<ProjectName>.point
photos/
  [photo files]
```

### records.csv

Includes observation records with fields such as:

- `record.id`
- `project`
- `username`
- `type`
- `latitude`
- `longitude`
- `UTM.zone`
- `UTM.east`
- `UTM.north`
- `ellipsoidHt`
- `error.m`
- `positionSource`
- `date.time`
- `notes`

### photos.csv

Includes photo metadata:

- `photo.id`
- `record.id`
- `photo.file`
- `date.time`
- `notes`

### tracking.csv

Includes breadcrumb tracking records for the active project.

### projectMetadata.txt

In V1l, `projectMetadata.txt` begins with:

```text
Point: Open archaeology siteless survey App V1l
Forager Archaeology Lab
```

followed by:

```text
Project Name: ...
Device Identifier: ...
Device Make and Model: ...
Creation Date (UTC): ...
```

### Native `.point` project package

The export ZIP also includes a native `.point` project file. This file is a portable JSON-based project package containing:

- Project metadata
- Observation records
- Tracking points
- Photo metadata
- Base64-encoded photo payloads

This `.point` file is intended for moving a complete project from one device/browser to another.

---

## 12. Importing a Project

V1l adds a home screen **import project** button.

Supported import types:

- `.point` native project package
- `.zip` export containing a `.point` package

Import behavior:

1. Adds the imported project to the project list if it does not already exist.
2. Imports or updates project metadata.
3. Merges records by `record.id`.
4. Merges tracking points.
5. Restores photos into browser storage.
6. Selects the imported project after import.

If a project file is malformed or lacks required fields, the app displays an error toast.

---

## 13. Offline Behavior

Point V1l is designed for offline field use once the app shell has been loaded and cached.

Offline-capable components:

- App interface
- Local project/username settings
- Records
- Photos
- Tracking points
- ZIP export dependency via local `jszip.min.js`
- PWA shell assets cached by `sw.js`

For reliable offline use:

1. Open the app while online once.
2. Confirm the service worker installs.
3. Add the PWA to the device home screen if desired.
4. Test recording a point and adding a photo before field deployment.
5. Test export while offline.

---

## 14. Browser Storage Notes

Point uses:

- `localStorage` for records, project lists, settings, project metadata, tracking data, and photo fallback metadata
- `IndexedDB` for primary photo persistence
- service worker cache for offline app-shell files

Storage may be cleared by the browser if the site is unused, if storage pressure is high, or if the user clears site data. Export project data regularly during fieldwork.

Recommended field practice:

- Export at least once per day
- Export before switching devices
- Export before clearing browser history/cache
- Keep copies of the ZIP and `.point` file in separate storage locations

---

## 15. Field Readiness Checklist

Before field deployment:

- [ ] App opens over HTTPS or localhost
- [ ] App installs as a PWA if desired
- [ ] GNSS permission granted
- [ ] Camera/photo permission works
- [ ] Compass/orientation permission granted where required
- [ ] Test point can be recorded
- [ ] Multiple photos can be added to the same record
- [ ] Photo lightbox opens and swipes between photos
- [ ] Export ZIP downloads successfully
- [ ] `.point` file is included in the export ZIP
- [ ] Import project workflow works on a second test device/browser
- [ ] Offline mode tested before leaving network coverage

---

## 16. Version Notes

### V1l highlights

- Survey subtitle displays project and username
- Compact coordinate display with no spaces between prefixes/values/units
- Multi-photo recording and visible photo grid improvements
- Full-screen photo lightbox with swipe navigation
- Metadata header updated with app name, version, and lab name
- Native `.point` project export/import support
- Home screen `import project` button
- Artifact buttons now include simple high-visibility icons

---

## 17. Caution

Point is intended as a lightweight browser-based field recording aid. Always verify coordinates, exports, and imported data before relying on them for final research, compliance, curation, or publication workflows.
