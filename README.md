# Point V1i PWA

**Point V1i PWA** is an offline-capable archaeological pedestrian survey application for recording artifact points, GNSS coordinates, photos, project metadata, movement tracks, and relocation bearings in the field.

This release is based on the V1h baseline and introduces targeted V1i updates while preserving existing app functionality.

---

## Core Purpose

Point is designed for mobile field recording during archaeological survey. It supports:

- Project-based point recording
- Username-based observer tracking
- Artifact/material class selection
- Browser GNSS coordinate capture
- UTM coordinate conversion
- IndexedDB photo attachment storage
- Continuous tracking logs
- Record review and filtering
- Relocation/navigation back to recorded points
- ZIP-based project data export
- Offline/PWA use when deployed with companion files

---

## V1i Changes from V1h

### 1. Relocation Tool Fix

The relocation tool now separates the target pointer from the north indicator:

- **AHEAD** remains fixed at the top of the relocation tool.
- The projectile point pointer rotates independently so that the top of the PNG graphic points toward the selected target relative to the user/device orientation.
- The **N** indicator rotates independently to show north relative to the user's current orientation.

This corrects the V1h behavior where the north indicator was fixed relative to the pointer graphic rather than independently reflecting north.

### 2. Sticky Record Detail Actions

On the Record Detail page, the following buttons are now sticky in a bottom action bar:

- `add photo`
- `relocate`

This keeps key field actions accessible even when a record contains long notes or many photos.

### 3. Active Username in Records

Each newly saved observation explicitly records the active username.

The `records.csv` export includes a `username` column so observer identity is preserved in exported project data.

---

## Required Project Files

A complete V1i deployment package should include:

```text
index.html
manifest.webmanifest
sw.js
jszip.min.js
WMPcompass.png
fal_logo.png
icons/icon-192.png
icons/icon-512.png
icons/maskable-512.png
README.md
```

### Notes

- `index.html` contains the main application interface and logic.
- `jszip.min.js` must be available locally for offline ZIP export.
- `sw.js` enables app-shell caching and offline startup.
- `manifest.webmanifest` enables installable PWA behavior.
- `WMPcompass.png` is used as the Point logo and relocation pointer graphic.
- `fal_logo.png` is used for Forager Archaeology Lab branding on the home page.

---

## Browser and Device Requirements

Point V1i is intended for modern mobile browsers.

Recommended:

- Android Chrome or Chromium-based browser
- iOS Safari or installed iOS PWA mode
- HTTPS hosting for GNSS access
- Device with GPS/GNSS sensor
- Device with orientation/compass support for relocation mode
- Sufficient local storage for photos and records

Important limitations:

- Browser GNSS generally requires HTTPS, except on `localhost`.
- Compass/orientation permissions may require a user gesture, especially on iOS.
- GNSS and compass quality vary by device, case, local magnetic interference, canopy, terrain, and sky visibility.
- The app should be field-tested on the exact devices used by survey crews.

---

## Installation / Deployment

### Option 1: GitHub Pages

1. Create a GitHub repository.
2. Upload the required project files.
3. Ensure `index.html`, `manifest.webmanifest`, `sw.js`, `jszip.min.js`, and image assets are in the expected paths.
4. Enable GitHub Pages from the repository settings.
5. Visit the published HTTPS URL on a mobile device.
6. Use the browser menu to install/add the app to the home screen.

### Option 2: Static Web Server

Host the files on any HTTPS-capable static web server.

Example file structure:

```text
/point-v1i/
  index.html
  manifest.webmanifest
  sw.js
  jszip.min.js
  WMPcompass.png
  fal_logo.png
  /icons/
    icon-192.png
    icon-512.png
    maskable-512.png
```

---

## Offline Use

Point V1i is designed to work offline after the first successful load if deployed with:

- `index.html`
- `manifest.webmanifest`
- `sw.js`
- local `jszip.min.js`
- required image/icon assets

To confirm offline behavior:

1. Open the hosted app while online.
2. Allow the service worker to install.
3. Reload the app once.
4. Switch the device to airplane mode.
5. Reopen the app from the browser or installed PWA icon.
6. Confirm the interface loads and existing local data remains accessible.

GNSS may still work offline depending on device hardware and operating system behavior, but map/network services are not required by Point V1i.

---

## Data Storage

Point V1i stores data locally in the browser.

### LocalStorage

Used for:

- Records
- Projects
- Usernames
- Settings
- Tracking logs
- Device identifier
- Project metadata

Storage keys include:

```text
point.records.v4
point.projects.v4
point.usernames.v4
point.settings.v4
point.track.v4
point.device_id.v4
point.project_metadata.v4
```

### IndexedDB

Used for photo attachments.

Database:

```text
PointDB_v1
```

Object store:

```text
photos
```

Photos are stored as browser `Blob` objects when supported.

---

## Exported ZIP Contents

Using `export data` creates a project ZIP file named:

```text
[project]_export.zip
```

The ZIP contains:

```text
records.csv
photos.csv
tracking.csv
projectMetadata.txt
/photos/
  [record-id]_01.jpg
  [record-id]_02.jpg
  ...
```

### records.csv

Includes one row per recorded observation.

Fields:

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
notes
```

### photos.csv

Includes one row per photo attachment.

Fields:

```text
photo.id
record.id
photo.file
date.time
notes
```

### tracking.csv

Includes continuous tracking points collected while tracking is active.

Fields:

```text
time.utc
latitude
longitude
ellipsoidHt
error.m
positionSource
```

### projectMetadata.txt

Automatically generated for each project.

Includes:

```text
Project Name
Device Identifier
Device Make and Model
Creation Date (UTC)
```

The default `miscellaneous` project receives metadata automatically the first time the app is opened.

---

## Using the App

### Start a Survey

1. Open the app.
2. Select or create a project.
3. Select or create a username.
4. Tap `survey`.
5. Wait for GNSS to acquire a position.
6. Tap an artifact/material class button to record a point.

Available type buttons include:

- lithic
- ceramic
- faunal
- metal
- groundstone
- TAR
- feature
- other

### Add Notes and Photos

1. Open `records`.
2. Select a record.
3. Add notes in the notes field.
4. Tap `save notes`.
5. Use the sticky `add photo` button to attach a photo.

### Relocate a Record

1. Open `records`.
2. Select a record.
3. Tap the sticky `relocate` button.
4. Hold the phone in the direction of travel.
5. Use the fixed `AHEAD` reference and rotating projectile pointer to move toward the target.
6. Use the independently rotating `N` indicator to interpret north relative to device orientation.

### Export Data

Tap `export data` from the Survey or Records page.

The project export ZIP is generated locally in the browser.

---

## Field Testing Checklist

Before operational field use, test the following:

- App loads over HTTPS.
- App installs as a PWA.
- App opens after airplane mode is enabled.
- GNSS coordinates update outdoors.
- Accuracy readout behaves as expected.
- Low-accuracy warning appears when appropriate.
- Points are saved with the correct project and username.
- `records.csv` includes the `username` column.
- Photos attach successfully and persist after reload.
- ZIP export includes CSVs, photos, and `projectMetadata.txt`.
- Relocation pointer aims toward known targets.
- `N` rotates independently of the pointer.
- Sticky `add photo` and `relocate` buttons remain visible on Record Detail page.
- Data remains available after closing and reopening the app.

---

## Data Management Cautions

Point V1i stores survey data locally in the browser until exported.

To reduce data-loss risk:

- Export data frequently.
- Verify exported ZIP contents before clearing browser storage.
- Avoid clearing site data during active fieldwork.
- Do not rely on a single device copy as the only data archive.
- Back up exported ZIP files at the end of each field session.

---

## Version Notes

### V1i

- Fixed relocation interface so the pointer aims toward the target relative to device orientation.
- Added independently rotating north indicator.
- Kept `AHEAD` fixed at top of relocation tool.
- Made `add photo` and `relocate` sticky on Record Detail page.
- Confirmed active username is stored with each new observation.
- Confirmed `records.csv` exports username.

### V1h Baseline Features Retained

- Project metadata auto-generation.
- `projectMetadata.txt` included in ZIP export.
- Home page settings button.
- Offline/PWA support.
- IndexedDB photo storage.
- ZIP project export.
- Tracking log export.
- Global navigation menu.
- Wake lock support during tracking.

---

## License / Use

No license is specified in this package. Add a project-specific license file if distributing Point V1i publicly or using it in a course, lab, or field project.

---

## Recommended Citation / Provenance Note

If used in archaeological fieldwork or instruction, document the deployed version and testing status in project records, for example:

```text
Field data were collected using Point V1i PWA, an offline-capable browser-based survey recording tool. The deployed package included index.html, manifest.webmanifest, sw.js, local jszip.min.js, WMPcompass.png, FAL branding assets, and app icons. Device GNSS and compass performance were field-tested before use.
```
