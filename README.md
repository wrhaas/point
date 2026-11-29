# Point V1k PWA

**Point** is an open archaeology siteless survey Progressive Web App (PWA) for recording geolocated field observations, attaching photographs, reviewing records, exporting project data, and relocating recorded points in the field.

Version: **V1k**

---

## Overview

Point V1k is designed for archaeological pedestrian survey and field documentation where observations are recorded as discrete geospatial points rather than as bounded archaeological sites. The app runs as a browser-based PWA and can be installed to a mobile device home screen.

Core functions include:

- Create/select a project and username.
- Record field observations by artifact/type button.
- Capture GNSS location, UTM coordinates, ellipsoid height, and positional error.
- Attach multiple photos to each record.
- Review, search, filter, and edit observation notes.
- Relocate to recorded observations using a compass-style bearing interface.
- Export records, photos, tracking data, and project metadata as a ZIP package.
- Operate as an offline-capable PWA once installed/cached.

---

## V1k Highlights

### Survey Page

- Home page subtitle updated to: **Open archaeology siteless survey**.
- Survey coordinate display no longer shows the `Source` line.
- UTM coordinates are displayed prominently using the same status color as GNSS accuracy:
  - Green = good accuracy
  - Yellow = moderate accuracy
  - Red = poor or stale accuracy
- UTM coordinate display uses whole-meter values and includes units:

```text
UTM 15N: E 640000 m, N 3612000 m +/- 3.2 m
```

- When position format is set to **Polar grid**, the Survey page displays latitude/longitude instead of UTM:

```text
N 32.636351°, W 91.403491° +/- 3.2 m
```

These latitude/longitude display changes affect only the interface. Stored/exported coordinate values remain unchanged.

### Record Photos

- Multiple photos can be attached to any record.
- All photos attached to a record are visible in the record’s photo panel.
- Tapping a photo opens a full-screen viewer.
- Users can swipe through all photos associated with the selected record.
- Previous/next controls are also available in the photo viewer.

### Relocate Page

- Bearing is reported relative to true north only:

```text
Bearing to target: 123° TN
```

- The relocate readout also reports:

```text
current heading (top of phone): [heading]°
Pointer points directly to target.
```

- The projectile-point pointer rotates toward the target relative to the user’s current phone orientation.
- The north indicator moves independently of the pointer.

### Links

- The Forager Archaeology Lab logo on the home page links to:

```text
https://www.foragerarchaeology.org
```

- The text link `www.foragerarchaeology.org` also links to the same URL.
- Both links open in a new browser tab/window.

---

## Recommended File Structure

```text
point-v1k/
├── index.html
├── README.md
├── manifest.webmanifest
├── sw.js
├── jszip.min.js
├── WMPcompass.png
├── fal_logo.png
└── icons/
    ├── icon-192.png
    ├── icon-512.png
    └── maskable-512.png
```

---

## Required Files

### `index.html`

Main single-page PWA application file.

### `manifest.webmanifest`

PWA manifest file defining the app name, theme color, display mode, and shortcut icons.

### `sw.js`

Service worker file for offline caching.

### `jszip.min.js`

Local JSZip library used to package exported survey data and photos into a ZIP file.

### `WMPcompass.png`

Primary projectile-point graphic used for:

- Page-header branding/logo.
- Relocate compass pointer.
- PWA/app visual identity.

### `fal_logo.png`

Forager Archaeology Lab logo used in the home page footer.

### `icons/`

PWA shortcut icon files:

- `icon-192.png`
- `icon-512.png`
- `maskable-512.png`

---

## PWA Manifest Icon Block

The manifest should include an icon block similar to:

```json
"icons": [
  {
    "src": "icons/icon-192.png",
    "sizes": "192x192",
    "type": "image/png",
    "purpose": "any"
  },
  {
    "src": "icons/icon-512.png",
    "sizes": "512x512",
    "type": "image/png",
    "purpose": "any"
  },
  {
    "src": "icons/maskable-512.png",
    "sizes": "512x512",
    "type": "image/png",
    "purpose": "maskable"
  }
]
```

---

## Service Worker Cache Recommendations

The service worker should cache the main app shell and image assets, including:

```javascript
const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./jszip.min.js",
  "./WMPcompass.png",
  "./fal_logo.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/maskable-512.png"
];
```

If the version changes, update the service worker cache name to force clients to refresh cached files.

Example:

```javascript
const CACHE_NAME = "point-v1k-pwa-cache-v1";
```

---

## Data Storage

Point V1k uses browser storage:

### LocalStorage

Used for records, project lists, usernames, settings, tracking points, project metadata, device ID, and fallback photo data.

Storage keys include:

```text
point.records.v4
point.projects.v4
point.usernames.v4
point.settings.v4
point.track.v4
point.device_id.v4
point.project_metadata.v4
point.photos_fallback.v4
```

### IndexedDB

Used for primary photo storage.

```text
Database: PointDB_v1
Object store: photos
```

Photos are stored with a localStorage fallback for browsers/devices where IndexedDB transactions fail.

---

## Exported ZIP Package

The **export data** function creates a ZIP package for the active project.

The ZIP includes:

```text
records.csv
photos.csv
tracking.csv
projectMetadata.txt
/photos/
```

### `records.csv`

Record schema:

```text
record.id,project,username,type,latitude,longitude,UTM.zone,UTM.east,UTM.north,ellipsoidHt,error.m,positionSource,date.time,notes
```

### `tracking.csv`

Tracking schema:

```text
time.utc,latitude,longitude,ellipsoidHt,error.m,positionSource
```

### `photos.csv`

Photo schema:

```text
photo.id,record.id,photo.file,date.time,notes
```

### `projectMetadata.txt`

Includes:

```text
Project Name
Device Identifier
Device Make and Model
Creation Date (UTC)
```

---

## Project and Tracking Behavior

The default project is:

```text
miscellaneous
```

When the active project is `miscellaneous`:

- Persistent tracking is disabled.
- The tracking button is red and non-blinking.
- The button label reads:

```text
tracking disabled for miscellaneous project
```

For named/non-miscellaneous projects, tracking can be enabled/disabled from the sticky Survey page tracking button.

---

## Default Relocate Target

If no record is selected for relocation, the app uses the default target:

```text
Record ID: Poverty Point
Type: forager mound site, 3500 BP
Latitude: 32.63635086180879
Longitude: -91.40349117418926
Datum: WGS 84
```

---

## GNSS and Accuracy

The app uses browser geolocation with high-accuracy mode enabled.

A fix is treated as stale if older than 10 seconds.

Low-accuracy capture threshold:

```text
5 m
```

If GNSS accuracy is worse than this threshold, the app prompts the user before saving the point.

---

## Install and Deployment Notes

For full PWA behavior, deploy the app over HTTPS or run locally through `localhost`.

Browser geolocation, device orientation, camera capture, and service workers may not function correctly from a plain local file URL.

Recommended deployment options:

- GitHub Pages
- Netlify
- Vercel
- Institutional HTTPS server
- Local development server using `localhost`

---

## Mobile Permissions

Point V1k may request access to:

- Location/GNSS
- Camera/photo capture
- Device orientation/compass
- Local browser storage

For best results in the field:

1. Open the PWA in a supported mobile browser.
2. Grant location permission.
3. Grant camera permission when adding photos.
4. Grant orientation/compass permission when using Relocate.
5. Install the PWA to the home screen before field deployment.

---

## Asset Provenance

The PWA icons and compass pointer derive from the Point app projectile-point graphic, `WMPcompass.png`.

`WMPcompass.png` is treated as the authoritative brand/pointer asset for this version.

---

## Version Notes

### V1k

- Updated home subtitle to **Open archaeology siteless survey**.
- Removed Survey page `Source` line.
- Updated UTM coordinate display to color-match GNSS accuracy.
- Added coordinate units after UTM easting/northing values.
- Added latitude/longitude display when position format is set to Polar Grid.
- Fixed multi-photo display behavior for records.
- Added full-screen photo viewer with swipe navigation.
- Updated Relocate readout to report bearing relative to true north only.
- Added explicit current phone heading and target-pointer explanation.
- Made FAL logo and website text link open `https://www.foragerarchaeology.org` in a new tab.

---

## Suggested Field Test Checklist

Before using Point V1k in the field, verify:

- [ ] PWA installs to home screen.
- [ ] Project and username can be selected or created.
- [ ] Survey page shows GNSS coordinates.
- [ ] UTM display uses prominent colored text and units.
- [ ] Polar Grid setting displays latitude/longitude in decimal degrees.
- [ ] Records save with username and project.
- [ ] Multiple photos can be attached to the same record.
- [ ] Photo thumbnails open in full-screen view.
- [ ] Swipe navigation works across photos.
- [ ] Relocate pointer rotates toward target.
- [ ] Bearing is reported as true north only.
- [ ] Export ZIP contains records, photos, tracking, and metadata.
- [ ] App works offline after initial cache.
