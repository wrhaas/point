# Point V1j PWA

**Point** is an offline-capable archaeological site survey Progressive Web App (PWA) for recording point observations, attaching photos, exporting project data, and relocating recorded or default target locations in the field.

Version: **V1j**  
Subtitle: **open archaeology site survey**

---

## Package Contents

A complete V1j deployment folder should include:

```text
index.html
manifest.webmanifest
sw.js
jszip.min.js
WMPcompass.png
fal_logo.png
icons/
  icon-192.png
  icon-512.png
  maskable-512.png
README.md
```

The app expects the projectile point graphic to be available as:

```text
WMPcompass.png
```

The app expects the Forager Archaeology Lab footer logo to be available as:

```text
fal_logo.png
```

---

## Core Features

### 1. Field Observation Recording

The Survey screen supports one-tap recording of artifact or observation types:

- lithic
- ceramic
- faunal
- metal
- groundstone
- tar
- feature
- other

Each saved record includes:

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

Records require a live browser geolocation fix. Demo/simulated positions are blocked from saving observations.

---

### 2. Project and Username Selection

The Home screen lets the user select or create:

- a project
- a username

These values are attached to new observations and tracking records.

The default project is:

```text
miscellaneous
```

Project metadata is automatically generated and exported with project data.

---

### 3. Miscellaneous Project Tracking Behavior

In **V1j**, background tracking is disabled when the active project is:

```text
miscellaneous
```

When this project is active, the sticky tracking button is shown in solid red and labeled:

```text
tracking disabled for miscellaneous project
```

The button does not blink and tracking points are not logged for the miscellaneous project.

For named field projects, the tracking button can be toggled normally.

---

### 4. Survey Coordinate Display

On the Survey screen, UTM coordinates are displayed prominently for outdoor visibility.

Coordinates are shown rounded to the nearest meter in this format:

```text
UTM [zone]: E [easting], N [northing] +/- [error] m
```

Example:

```text
UTM 15N: E 640321, N 3612278 +/- 3.4 m
```

Notes:

- Easting and northing values are rounded for display only.
- Coordinate values are shown without trailing `m` units.
- Units are shown only after the error term.
- Stored/exported coordinates retain their underlying numeric precision.

---

### 5. Photo Attachments

Photos can be attached from the Record Detail screen using the sticky **add photo** button.

V1j includes a more robust photo-saving workflow:

- IndexedDB photo storage is attempted first.
- Captured images are normalized with preview data.
- If IndexedDB fails, a local fallback store is used.
- Photos are included in project ZIP exports when available.

Photos are indexed by record ID and exported in the `/photos/` folder.

---

### 6. Relocation Tool

The Relocate screen provides a bearing and distance tool for returning to a target location.

The compass display includes:

- a fixed **AHEAD** reference at the top of the tool
- a rotating projectile point pointer toward the target relative to user heading
- an independently rotating **N** indicator showing north relative to user orientation

The relocation display uses live GNSS position and device orientation when available.

---

## Default Relocate Target in V1j

If no saved record has been selected for relocation, V1j uses the following default target:

```text
Record ID: Poverty Point
Type: forager mound site, 3500 BP
Latitude: 32.63635086180879
Longitude: -91.40349117418926
Datum: WGS 84
```

This allows the Relocate tool to open with a meaningful default target even before any project records have been created.

---

## Data Export

Project data can be exported as a ZIP archive from the app.

The ZIP includes:

```text
records.csv
photos.csv
tracking.csv
projectMetadata.txt
photos/
```

### records.csv

Contains all saved observations for the active project.

Header:

```text
record.id,project,username,type,latitude,longitude,UTM.zone,UTM.east,UTM.north,ellipsoidHt,error.m,positionSource,date.time,notes
```

Numeric values are exported without quotes. Missing elevation values are exported as:

```text
NA
```

### tracking.csv

Contains tracking points for the active project, except when the project is `miscellaneous`, where tracking is disabled.

Header:

```text
time.utc,latitude,longitude,ellipsoidHt,error.m,positionSource
```

### photos.csv

Indexes exported photo files.

Header:

```text
photo.id,record.id,photo.file,date.time,notes
```

### projectMetadata.txt

Automatically generated metadata file containing:

- Project Name
- Device Identifier
- Device Make and Model
- Creation Date in UTC

---

## Offline Use

Point V1j is designed as a local-first PWA.

For offline use, deploy all package files together in the same directory structure and serve them over HTTPS or localhost.

Important files for offline operation:

```text
index.html
sw.js
manifest.webmanifest
jszip.min.js
WMPcompass.png
fal_logo.png
icons/
```

The service worker caches the app shell and local dependencies. The app does not require a CDN for ZIP export when `jszip.min.js` is present locally.

---

## Browser and Device Requirements

Recommended:

- Modern Android Chrome or Chromium-based mobile browser
- HTTPS deployment or localhost testing
- Browser geolocation permission enabled
- Camera permission enabled for photo capture
- Device orientation permission enabled for relocation compass behavior

Some iOS browsers may require explicit orientation permission prompts and may vary in PWA behavior.

---

## Deployment Notes

1. Place all files in the same web directory.
2. Confirm `index.html` references:

```html
<link rel="manifest" href="manifest.webmanifest">
<script src="jszip.min.js"></script>
```

3. Confirm `sw.js` cache version matches the deployed version, ideally:

```text
point-v1j-pwa-cache-v1
```

4. Serve over HTTPS.
5. Open the app once online to cache the app shell.
6. Test offline loading before field deployment.

---

## Pre-Field Test Checklist

Before field use, verify:

- [ ] App opens from `index.html`.
- [ ] PWA can be installed to the home screen.
- [ ] Geolocation permission works.
- [ ] Survey screen displays live UTM coordinates as `E [value], N [value] +/- [error] m`.
- [ ] New named project can be created.
- [ ] New username can be created.
- [ ] Records save under a non-demo real GNSS position.
- [ ] `miscellaneous` project disables tracking.
- [ ] Named projects allow tracking toggle.
- [ ] Record Detail screen opens.
- [ ] Add photo opens camera and saves photo.
- [ ] Relocate opens with Poverty Point default when no record is selected.
- [ ] Relocate opens selected record target when launched from a record.
- [ ] Export ZIP downloads successfully.
- [ ] ZIP contains `records.csv`, `photos.csv`, `tracking.csv`, `projectMetadata.txt`, and `/photos/`.
- [ ] App still opens after device goes offline.

---

## Version Notes: V1j

V1j updates from the V1i baseline include:

1. Default relocation target set to Poverty Point.
2. Photo saving hardened with IndexedDB plus fallback persistence.
3. Tracking disabled for the `miscellaneous` project.
4. Survey UTM coordinate display enlarged and reformatted for field visibility.

---

## Attribution

Point is designed for archaeological survey workflows and field data collection.

Footer branding references:

```text
Forager Archaeology Lab
www.foragerarchaeology.org
```
