# Point V1l PWA

**Point: Open archaeology siteless survey App V1l**  
**Forager Archaeology Lab**

Point is a mobile-first, offline-capable progressive web app for siteless archaeological survey. It records one-tap observations with GNSS coordinates, project/user metadata, optional notes, attached photos, tracking points, and exportable project data.

Version **V1l** builds from the V1k baseline and includes the corrected multi-photo recording workflow, native project export/import support, compact coordinate formatting, artifact button icons, and updated project metadata headers.

---

## Package Contents

A complete V1l deployment should include:

```text
/index.html
/jszip.min.js
/sw.js
/manifest.webmanifest
/WMPcompass.png
/fal_logo.png
/icons/icon-192.png
/icons/icon-512.png
/icons/maskable-512.png
```

Recommended GitHub Pages structure:

```text
point/
├── index.html
├── jszip.min.js
├── sw.js
├── manifest.webmanifest
├── WMPcompass.png
├── fal_logo.png
└── icons/
    ├── icon-192.png
    ├── icon-512.png
    └── maskable-512.png
```

---

## Version

```text
Point V1l PWA
```

The app badge displays:

```text
V1l PWA
```

In demo mode, it displays:

```text
V1l PWA demo
```

---

## Major Features

### 1. One-Tap Archaeological Observation Recording

The Survey page provides large field-ready artifact buttons for:

- lithic
- ceramic
- faunal
- metal
- groundstone
- TAR
- feature
- other

Each tap creates a record containing:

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

Records are saved locally in browser storage.

---

### 2. Survey Page Project/User Subtitle

The Survey page subtitle displays the active project name and username:

```text
<Project Name> — <Username>
```

Example:

```text
Poverty_Point_Test — WRH
```

---

### 3. Compact Coordinate Display

V1l removes spaces between coordinate prefixes, values, and unit suffixes on the Survey page.

Example UTM display:

```text
UTM 15N: E451240m, N3612450m +/- 1.2 m
```

Example Polar Grid display:

```text
N32.636351°, W91.403491° +/- 1.2 m
```

The underlying data schema is unchanged.

---

### 4. Artifact Button Icons

Survey buttons include simple color-coded icons optimized for outdoor visibility and colorblind accessibility:

| Type | Icon | Color |
|---|---|---|
| lithic | triangle | amber/yellow |
| ceramic | circle | vivid orange |
| faunal | horizontal rectangle | sky blue |
| metal | vertical rectangle | light steel/silver |
| groundstone | horizontal oval | mint/teal |
| TAR | diamond | plum/purple |
| feature | pentagon | spring green |
| other | question mark | salmon red |

---

### 5. Corrected Multi-Photo Record Attachments

V1l includes a corrected photo attachment workflow.

Each record can now support multiple attached photos. Photos should:

- Open the device camera from the Record Detail page.
- Save to the selected record.
- Use sequential filenames.
- Appear immediately in the record photo grid.
- Increment the displayed photo count.
- Work for multiple photos on the same record.
- Work for photos attached to different records.

Example photo filenames:

```text
photos/20261130142233123_01.jpg
photos/20261130142233123_02.jpg
photos/20261130142233123_03.jpg
```

Photo storage uses IndexedDB as the primary store, with localStorage fallback support.

Important implementation behavior:

- Each photo has a unique `photo.id`.
- Each photo links to a parent `record.id`.
- The record detail page queries all photos matching the current `record.id`.
- The photo grid renders all matching photos.
- A full-screen lightbox supports viewing photos with previous/next controls and swipe navigation.

---

### 6. Record Review and Detail Pages

The Records page supports:

- Project-specific record review
- Search
- Type filtering
- Date filtering
- Photo count display
- Tap-to-open record detail

The Record Detail page supports:

- Full record metadata review
- Notes editing
- Add Photo
- Photo grid
- Full-screen photo viewer
- Relocate to record

---

### 7. Relocate Function

The Relocate page supports live return navigation to a selected record or the default fallback target.

It displays:

- Record ID
- Record type
- Target GNSS error
- Current GNSS error
- Distance to target
- Bearing to target relative to True North
- Current heading of the top of the phone
- Dynamic compass pointer using `WMPcompass.png`

The bearing label uses:

```text
Bearing to target: X° TN
```

The compass pointer is intended to point directly toward the target.

---

### 8. Project Tracking

When a non-miscellaneous project is active, starting a survey enables tracking by default.

Tracking points include:

```text
time.utc
latitude
longitude
ellipsoidHt
error.m
positionSource
```

Tracking is disabled for the `miscellaneous` project by design.

---

### 9. Export Data

The export feature creates a ZIP package containing:

```text
records.csv
photos.csv
tracking.csv
projectMetadata.txt
<ProjectName>.point
/photos/
```

The `/photos/` folder contains exported image files linked to their parent records through `photos.csv`.

---

### 10. Project Metadata Header

In V1l, `projectMetadata.txt` begins with:

```text
Point: Open archaeology siteless survey App V1l
Forager Archaeology Lab
```

Then it includes:

```text
Project Name
Device Identifier
Device Make and Model
Creation Date (UTC)
```

Example:

```text
Point: Open archaeology siteless survey App V1l
Forager Archaeology Lab
Project Name: Poverty_Point_Test
Device Identifier: 123e4567-e89b-12d3-a456-426614174000
Device Make and Model: Linux armv8l | Mozilla/5.0 ...
Creation Date (UTC): 2026-11-30T18:25:00.000Z
```

---

### 11. Native `.point` Project Export and Import

V1l creates a native project file inside each export ZIP:

```text
<ProjectName>.point
```

The `.point` file is a portable project bundle that can be shared with another device and imported into Point.

It contains:

- Project metadata
- Records
- Tracking points
- Photo metadata
- Base64-encoded photo payloads

The Home page includes an:

```text
import project
```

button.

Supported import formats:

```text
.point
.zip containing an embedded .point file
```

Import restores:

- Project name
- Project metadata
- Survey records
- Tracking data
- Photo records
- Photo image payloads

---

## CSV Schemas

### records.csv

```csv
record.id,project,username,type,latitude,longitude,UTM.zone,UTM.east,UTM.north,ellipsoidHt,error.m,positionSource,date.time,notes
```

### photos.csv

```csv
photo.id,record.id,photo.file,date.time,notes
```

### tracking.csv

```csv
time.utc,latitude,longitude,ellipsoidHt,error.m,positionSource
```

---

## Offline/PWA Behavior

Point V1l is designed to run as a PWA with offline app-shell support.

Offline support depends on:

```text
sw.js
manifest.webmanifest
jszip.min.js
```

The service worker caches the app shell and local dependencies so that the app can open without network access after initial load.

For best results:

1. Deploy over HTTPS.
2. Open the app once while online.
3. Confirm it loads correctly.
4. Install it to the Android home screen if desired.
5. Test offline before field deployment.

---

## Required Browser Permissions

Point requires or benefits from:

- Location access for GNSS recording
- Camera access for photo attachments
- Device orientation access for compass/relocation behavior
- Local browser storage for records, tracking, project metadata, and photos

On Android Chrome, test in the normal Chrome browser rather than an embedded browser.

Avoid testing from:

- Gmail embedded browser
- Google Drive preview
- Facebook/Instagram embedded browsers
- LMS embedded browsers
- local `file:///` paths

Use HTTPS, for example:

```text
https://<username>.github.io/point/
```

---

## Clearing Old PWA Cache During Updates

When replacing an older version, Android Chrome or the installed PWA may retain cached files.

Recommended update procedure:

1. Commit the new `index.html`, `sw.js`, `manifest.webmanifest`, and dependency files.
2. Increment the service worker cache name in `sw.js` if needed.
3. On the phone, open Chrome site settings for the app domain.
4. Clear site data.
5. Remove the installed PWA icon if present.
6. Reopen the HTTPS URL.
7. Reload.
8. Reinstall the PWA if desired.

---

## Field Test Checklist

Before field use, confirm:

- The app opens on Android Chrome.
- Location permission is granted.
- Camera permission is granted.
- Survey page shows the correct project and username.
- UTM coordinates display in compact format.
- A lithic/ceramic/etc. record can be created.
- A first photo can be attached to a record.
- A second photo can be attached to the same record.
- Photos appear in the photo grid.
- Photo count updates correctly on the Records page.
- Photos can be attached to another record.
- Export ZIP downloads successfully.
- `records.csv`, `photos.csv`, `tracking.csv`, `projectMetadata.txt`, and `/photos/` are present.
- The `.point` file is included in the export ZIP.
- A `.point` file can be imported on another device.
- Imported records and photos appear correctly.
- The app opens offline after initial online load.

---

## Known Limitations and Cautions

- Browser storage limits vary by device and browser.
- Large photos can consume local storage quickly.
- IndexedDB support is required for best photo persistence.
- localStorage fallback is useful but not ideal for large photo collections.
- Device compass behavior varies by phone model and browser.
- GNSS accuracy depends on device hardware, sky visibility, and environmental conditions.
- Sensitive archaeological site data should be handled according to project, institutional, and legal requirements.
- Exported ZIP and `.point` files may contain precise locations and photos; share only with authorized users.

---

## Recommended Deployment

For GitHub Pages:

1. Create or use the repository folder:

```text
point/
```

2. Add the package files.
3. Confirm file paths match:

```text
./index.html
./sw.js
./manifest.webmanifest
./jszip.min.js
./WMPcompass.png
./fal_logo.png
./icons/icon-192.png
./icons/icon-512.png
./icons/maskable-512.png
```

4. Enable GitHub Pages.
5. Visit the live HTTPS URL.
6. Test on Android Chrome.

---

## Version Notes: V1l

V1l includes the following major changes from the V1k baseline:

- Survey subtitle now displays project and username.
- Survey coordinate display uses compact prefix/value/unit formatting.
- Multi-photo record attachment behavior has been corrected.
- Project metadata export includes the Point app title/version and Forager Archaeology Lab header.
- Export includes a native `.point` project file.
- Home page includes project import.
- Survey artifact buttons include high-visibility geometric icons.

---

## Credits

**Point: Open archaeology siteless survey App**  
**Forager Archaeology Lab**  
<https://www.foragerarchaeology.org>
