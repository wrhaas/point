# Point V1h PWA

Point V1h is a single-file Progressive Web App (PWA) for archaeological pedestrian survey, point recording, photo attachment, tracking, record review, and relocation guidance.

This release is based on the Point V1g baseline and adds V1h project metadata export, relocation compass label behavior changes, and a home-page settings shortcut.

## Package Contents

A typical Point V1h deployment folder should include:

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

## Version

```text
Point V1h PWA
```

Visible in the app as:

```text
V1h PWA
```

Demo mode may display:

```text
V1h PWA demo
```

## Major Features

- Mobile-first archaeological field recording interface
- Project and username selection
- Default project support using `miscellaneous`
- Eight one-tap recording categories:
  - lithic
  - ceramic
  - faunal
  - metal
  - groundstone
  - TAR
  - feature
  - other
- Browser GNSS/geolocation recording
- UTM coordinate conversion
- WGS84 spatial datum display
- Ellipsoid height storage
- GNSS error storage
- Low-accuracy confirmation prompt
- Record search, filter, review, and detail pages
- Notes editing per record
- Photo attachment using IndexedDB Blob storage
- Project ZIP export with records, photos, tracking, and project metadata
- Tracking toggle with sticky Survey-page control
- Screen Wake Lock support while tracking is active
- Relocate tool with projectile-point bearing needle
- Universal navigation menu
- PWA manifest and service-worker support

## V1h Changes from V1g

### 1. Project Metadata File

When a project is created, Point V1h automatically generates a project metadata record containing:

```text
Project Name
Device Identifier
Device Make and Model
Creation Date (UTC)
```

The metadata is persisted in browser localStorage and included during project export as:

```text
projectMetadata.txt
```

The default `miscellaneous` project receives a metadata record automatically the first time the app is opened.

### 2. Relocation Tool N Label Behavior

In the relocation tool:

- `AHEAD` remains fixed at the top of the compass tool.
- The projectile-point graphic rotates to indicate the target direction relative to the top of the phone.
- The `N` label is fixed relative to the rotating bearing needle graphic rather than fixed to the screen.

This means the `N` label rotates with the projectile-point bearing group while `AHEAD` remains a stable forward-facing reference.

### 3. Home Page Settings Button

A dedicated `settings` button has been added to the Home page, allowing direct navigation from Home to Settings.

## Field Workflow

### 1. Open the App

Open `index.html` from the hosted PWA location. For full PWA behavior, the app should be served over HTTPS or from localhost during testing.

### 2. Select or Create a Project

On the Home page:

1. Select an existing project or choose `New project...`.
2. Enter the project name if creating a new project.
3. Select or create a username.
4. Tap `survey` to begin recording.

If this is the first app launch, the default project is:

```text
miscellaneous
```

### 3. Record Points

On the Survey page, tap one of the eight category buttons to save a point.

If GNSS error is greater than the low-accuracy threshold, the app prompts for confirmation before recording.

### 4. Review Records

Use the `records` button or the global navigation menu to open the Records page.

Records can be searched and filtered by:

- Text search
- Type
- Date

Tap a record to open its detail page.

### 5. Add Notes and Photos

On the Record detail page:

- Edit and save notes.
- Add photos using the device camera or image picker.
- Open the Relocate tool for that record.

Photos are stored in IndexedDB as Blob objects for improved mobile compatibility.

### 6. Relocate a Record

Open a record and tap `relocate`.

The Relocate tool uses:

- Current live GNSS position
- Target record latitude and longitude
- Device orientation / compass heading, when available

The projectile-point graphic rotates to indicate the direction to the target relative to the phone. Point the top of the phone toward the bearing indicated by the graphic to walk toward the object.

## Export Contents

Project export creates a ZIP file named approximately:

```text
<project_name>_export.zip
```

The ZIP contains:

```text
records.csv
photos.csv
tracking.csv
projectMetadata.txt
/photos/
```

### records.csv

Contains recorded point data for the active project, including:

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

Contains the photo index for photos associated with the active project:

```text
photo.id
record.id
photo.file
date.time
notes
```

### tracking.csv

Contains tracking points for the active project:

```text
time.utc
latitude
longitude
ellipsoidHt
error.m
positionSource
```

### projectMetadata.txt

Contains project-level metadata:

```text
Project Name: <project name>
Device Identifier: <persistent browser/device identifier>
Device Make and Model: <platform and browser user-agent information>
Creation Date (UTC): <ISO UTC timestamp>
```

## Data Storage

Point V1h uses browser storage.

### localStorage Keys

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

Photo blobs are stored in:

```text
Database: PointDB_v1
Object store: photos
```

## Sensor and Accuracy Notes

Point V1h depends on browser-provided geolocation and orientation APIs.

Important cautions:

- GNSS accuracy depends on the device, sky view, terrain, canopy, nearby structures, and multipath conditions.
- Device orientation depends on magnetometer / IMU behavior and may require calibration.
- Browser support for compass heading varies across iOS, Android, and desktop browsers.
- GNSS course-over-ground is not reliable when the user is stationary or moving slowly.
- For pedestrian relocation, the device compass is generally more useful than GNSS movement heading because the user may pivot in place while searching.

## PWA Deployment Notes

For best results:

1. Host the folder over HTTPS.
2. Keep `index.html`, `manifest.webmanifest`, `sw.js`, and assets in the expected relative paths.
3. Use a real local copy of `jszip.min.js` if offline ZIP export is required.
4. Confirm that the service worker cache list matches the actual deployed filenames.
5. Test installation and offline loading on the intended field devices.

## Known Limitations

- A web PWA cannot guarantee continuous GNSS tracking if the operating system suspends the browser or aggressively manages background activity.
- Screen Wake Lock can help while the app is foregrounded, but support varies by browser and platform.
- Device make/model is inferred from browser platform and user-agent information, which may be incomplete or privacy-limited.
- Compass behavior may require user permission and physical calibration.
- Data is stored locally in the browser until exported; clearing browser storage may delete records and photos.

## Recommended Field Testing Checklist

Before field deployment, test the following on the actual survey devices:

- App opens over HTTPS
- PWA installs successfully
- Location permission works
- Compass/orientation permission works
- Point recording works outdoors
- Low-accuracy warning appears when expected
- Records page search and filters work
- Notes save correctly
- Photos attach and persist after app restart
- Relocate pointer behaves correctly while walking and rotating the phone
- Tracking toggle records track points
- ZIP export downloads successfully
- ZIP contains `records.csv`, `photos.csv`, `tracking.csv`, `projectMetadata.txt`, and photo files
- Exported CSV files open correctly in spreadsheet/GIS workflows

## Credits

Developed for archaeological field survey workflows associated with Forager Archaeology Lab.

Website:

```text
https://www.foragerarchaeology.org
```
