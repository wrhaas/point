# Point V1l PWA

**Point** is an offline-first progressive web app for open archaeology siteless survey. It is designed for mobile field recording of survey observations, photos, GNSS position data, track logs, and relocation targets.

Version: **V1l**  
Lab: **Forager Archaeology Lab**  
Website: [https://www.foragerarchaeology.org](https://www.foragerarchaeology.org)

---

## 1. Overview

Point V1l supports:

- Project and username-based survey sessions
- One-tap artifact/observation recording
- GNSS-based WGS84 latitude/longitude and UTM coordinate display
- Accuracy-colored location readout
- Optional track logging for non-miscellaneous projects
- Record review and notes editing
- Multi-photo attachment per record
- Photo lightbox viewing with swipe navigation
- Relocation compass/pointer workflow
- ZIP data export with CSVs, photos, metadata, and a native `.point` project archive
- Project import from native Point project files
- Offline/PWA deployment with manifest and service worker support

---

## 2. Required File Structure

Place the app files together in the same web directory unless your deployment intentionally changes paths.

Recommended structure:

```text
/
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

### Important Dependency

Point V1l requires the **official JSZip** library file saved locally as:

```text
jszip.min.js
```

Use the official JSZip 3.10.x minified distribution. The native `.point` project format is a ZIP container, so export and import depend on full JSZip ZIP read/write support.

---

## 3. Installation / Deployment

### Local Testing

For full browser features, run the app from a local web server, not by double-clicking `index.html`.

Example:

```bash
python3 -m http.server 8000
```

Then open:

```text
http://localhost:8000
```

### Mobile / Field Deployment

For GNSS and PWA behavior on phones, deploy over HTTPS.

Examples:

- GitHub Pages
- Netlify
- Cloudflare Pages
- Institutional HTTPS web server

Most mobile browsers require **HTTPS** for geolocation, service workers, and installed PWA behavior.

---

## 4. Home Screen Workflow

On launch, the Home page lets the user select or create:

- **Project**
- **Username**

Available buttons:

- **survey** — begins field recording
- **records** — opens the record review page
- **import project** — imports a native Point project file
- **settings** — opens display/session settings

The home page subtitle is:

```text
Open archaeology siteless survey
```

The FAL logo and website link open:

```text
https://www.foragerarchaeology.org
```

---

## 5. Survey Page

The Survey page subtitle displays:

```text
<project name> — <username>
```

Example:

```text
miscellaneous — WRH
```

### Artifact Buttons

The Survey page includes eight one-tap artifact/observation buttons with Okabe–Ito-inspired colorblind-friendly icon colors:

| Type | Icon | Color |
|---|---|---|
| lithic | triangle | yellow `#F0E442` |
| ceramic | circle | orange `#E69F00` |
| faunal | horizontal rectangle | sky blue `#56B4E9` |
| metal | vertical rectangle | white `#FFFFFF` |
| groundstone | horizontal oval | bluish green `#009E73` |
| tar | diamond | reddish purple `#CC79A7` |
| feature | pentagon | vermilion `#D55E00` |
| other | question mark | blue `#0072B2` |

Tapping a button records a point if a current, non-stale GNSS fix is available.

---

## 6. Geolocation Display

Point uses browser geolocation and records positions in WGS84.

The Survey page displays:

- UTM coordinates when position format is set to UTM
- Latitude/longitude when position format is set to Polar Grid
- `ellipsoidHt`
- GNSS error/accuracy as part of the coordinate line

### Survey Coordinate Spacing

On the **Survey page only**, coordinate prefixes, values, and units are compacted.

Example UTM display:

```text
UTM 15N: E451240m, N3612450m +/- 1.2m
```

Example latitude/longitude display:

```text
N32.636351°, W91.403491° +/- 1.2m
```

Other pages retain normal spacing for readability.

---

## 7. Tracking Behavior

Tracking records periodic background breadcrumb points for non-miscellaneous projects.

For the default project:

```text
miscellaneous
```

tracking is disabled. The tracking button displays:

```text
tracking disabled for miscellaneous project
```

For other projects, tracking may be toggled on/off from the Survey page sticky tracking button.

---

## 8. Records Page

The Records page supports:

- Record search
- Type filtering
- Date filtering
- Sticky export data button
- Record detail access

Each record card displays:

- Record ID
- Type
- Username
- Date/time
- GNSS error
- Notes summary
- Photo count

---

## 9. Record Detail and Photos

The Record Detail page supports:

- Viewing record metadata
- Editing and saving notes
- Adding multiple photos to a single record
- Viewing photo thumbnails in a grid
- Opening photos in a full-screen viewer
- Swiping through all photos attached to that record
- Relocating to the selected record

### Photo Storage

Photos are stored in IndexedDB using clean keys:

```text
photoId
recordId
```

This avoids the earlier IndexedDB dotted-key issue caused by keys such as:

```text
photo.id
record.id
```

The app also retains CSV-compatible dotted fields in the metadata for export compatibility.

### Photo Compression

Before saving, photos are compressed with canvas resizing to reduce storage and export memory pressure. The target maximum image dimension is approximately 1600 px.

---

## 10. Relocate Page

The Relocate page provides:

- Target record ID
- Target type
- Target GNSS error
- Current GNSS error
- Distance to target
- Bearing to target relative to true north
- Current heading information
- A pointer graphic using `WMPcompass.png`

Default relocation target:

```text
Record ID: Poverty Point
Type: forager mound site, 3500 BP
Latitude: 32.63635086180879
Longitude: -91.40349117418926
Datum: WGS84
```

---

## 11. Export Data

Export creates a project ZIP package containing:

```text
records.csv
photos.csv
tracking.csv
projectMetadata.txt
photos/
<project>.point
```

### CSV Files

- `records.csv` contains survey observations.
- `photos.csv` contains photo metadata.
- `tracking.csv` contains breadcrumb track points.

Missing numeric values are exported as:

```text
NA
```

### projectMetadata.txt

The metadata file begins with:

```text
Point: Open archaeology siteless survey App V1l
Forager Archaeology Lab
```

Then includes:

- Project Name
- Device Identifier
- Device Make and Model
- Creation Date UTC

### Native `.point` File

The `.point` file is a ZIP-based Point project container. It contains:

```text
project.json
photos/
```

This format is designed for sharing a project with another device and importing it back into Point.

---

## 12. Import Project

Use the **import project** button on the Home page to import a Point project file.

Supported import inputs:

- Native `.point` ZIP container
- Export ZIP containing a `.point` file

Import restores:

- Project registration
- Project metadata
- Records
- Track points
- Photo blobs into IndexedDB

The import routine deduplicates records by `record.id` and track entries by project/time key.

### iOS Note

The file input intentionally does not restrict accepted extensions, because iOS may not recognize custom `.point` files if the `accept` attribute is too restrictive.

---

## 13. IndexedDB Upgrade Warning

If an older Point tab is open during database upgrade, the browser may block the IndexedDB migration. In that case, the app displays:

```text
Database upgrade waiting. Close other Point tabs and reload.
```

To resolve:

1. Close all open Point tabs/windows.
2. Reopen Point V1l.
3. Confirm that photos save normally.

---

## 14. Recommended Field Test Before Deployment

Before using Point V1l in fieldwork, perform this test on the actual target phone/tablet:

1. Open the app over HTTPS.
2. Select or create a non-miscellaneous project and username.
3. Record at least two survey points.
4. Attach three photos to the first record.
5. Attach two photos to the second record.
6. Close and reopen the app.
7. Confirm all records and photos persist.
8. Export data.
9. Confirm the ZIP contains CSVs, metadata, photos, and a `.point` file.
10. Import the `.point` file on another device or after clearing site data.
11. Confirm all observations and photos import successfully.
12. Check coordinate display in both UTM and Polar Grid modes.
13. Check the app outdoors in direct sunlight.

---

## 15. Known Operational Notes

- Geolocation requires HTTPS or localhost.
- Device orientation/heading support varies by browser and operating system.
- iOS may require a user gesture before compass/orientation permission can be requested.
- Very large photo sets can still create memory pressure during export, though V1l uses photo compression and ZIP-based project packaging to reduce the risk.
- Service worker caches may need to be refreshed or versioned when deploying updates.
- Use the official JSZip library for reliable `.point` import/export.

---

## 16. Suggested Deployment Checklist

Before publishing V1l:

- [ ] Confirm `index.html` references the correct version label.
- [ ] Confirm `manifest.webmanifest` is present.
- [ ] Confirm `sw.js` cache list includes all required files.
- [ ] Confirm `jszip.min.js` is the official JSZip minified build.
- [ ] Confirm `WMPcompass.png` is present.
- [ ] Confirm FAL logo path is valid or remove the logo reference.
- [ ] Confirm icon files are present under `/icons/`.
- [ ] Clear old PWA cache on test devices before final testing.
- [ ] Run the field test checklist above.

---

## 17. License / Attribution Placeholder

Add project-specific license, data-use, and attribution terms here before public release.

Recommended items to document:

- Software license
- Archaeological data ownership
- Field data privacy policy
- Photo use permissions
- Institutional affiliation
- Citation format

---

## 18. Version History

### V1l

- Survey subtitle now shows project and username.
- Survey coordinate display compacted.
- Multi-photo record attachment fixed through IndexedDB schema revision.
- Metadata header added.
- Native ZIP-based `.point` project export/import added.
- Home screen import button added.
- Artifact button icons added using Okabe–Ito-friendly colors.
- Photo compression added.
- IndexedDB upgrade blocked warning added.
- Export/import quality-control fixes applied.
