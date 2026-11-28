# Point V1f PWA

**Point V1f PWA** is an open archaeology site survey Progressive Web App for field recording artifact points, GNSS accuracy, photographs, tracking logs, and relocation bearings.

This version is based on the V1e baseline and includes the V1f interface and relocation updates.

---

## Version

```text
Point V1f PWA
```

Visible app badge:

```text
V1f PWA
```

Demo mode badge:

```text
V1f PWA demo
```

---

## V1f Updates

V1f includes the following changes from the V1e baseline:

1. **Home page records button**
   - The home page no longer includes an `export data` button.
   - It now includes a `records` button that takes the user directly to the Records page after validating project and username.

2. **Home subtitle updated**
   - Subtitle changed from:

   ```text
   open archaeology site survey app
   ```

   to:

   ```text
   open archaeology site survey
   ```

3. **Sticky tracking button**
   - The tracking button on the Survey page is now displayed in a sticky bottom footer.
   - The sticky tracking control is visible only on the Survey page.

4. **Review records button renamed**
   - The Survey page `review records` button is now labeled:

   ```text
   records
   ```

5. **Relocate pointer behavior revised**
   - The projectile point graphic is fixed at the top of the relocate compass display.
   - The top of the graphic represents the direction of the target location.
   - The magnetic north dial rotates relative to the user's heading and the target bearing.
   - The `MN` marker moves around the dial while the projectile point remains pointed toward the target direction.

---

## Required Files

A complete V1f PWA folder should contain:

```text
Point_V1f_PWA/
  index.html
  manifest.webmanifest
  sw.js
  jszip.min.js
  WMPcompass.png
  fal_logo.png
  README.md
  icons/
    icon-192.png
    icon-512.png
    maskable-512.png
```

---

## Main App File

The primary application file is:

```text
index.html
```

The app expects this local script file:

```html
<script src="jszip.min.js"></script>
```

The app also expects this PWA manifest link in the document head:

```html
<link rel="manifest" href="manifest.webmanifest">
```

---

## Asset Notes

### WMPcompass.png

Used for:

- Header branding
- Relocate pointer graphic
- Visual identity of the Point app

### fal_logo.png

Used for:

- Forager Archaeology Lab footer branding

### Icon files

The manifest expects these files:

```text
icons/icon-192.png
icons/icon-512.png
icons/maskable-512.png
```

Recommended icon composition:

- Square PNG canvas
- Dark background matching `#11100d`
- Projectile point centered
- Generous padding, especially for `maskable-512.png`

---

## Data Storage

V1f preserves the V1e storage keys:

```text
point.records.v4
point.projects.v4
point.usernames.v4
point.settings.v4
point.track.v4
```

Photos are stored in IndexedDB:

```text
PointDB_v1
```

Object store:

```text
photos
```

---

## Exported ZIP Contents

The project export creates a ZIP file named:

```text
[project_name]_export.zip
```

The ZIP contains:

```text
records.csv
photos.csv
tracking.csv
photos/
  [record_id]_01.jpg
  [record_id]_02.jpg
  ...
```

---

## CSV Schemas

### records.csv

```text
record.id,project,username,type,latitude,longitude,UTM.zone,UTM.east,UTM.north,ellipsoidHt,error.m,positionSource,date.time,notes
```

### tracking.csv

```text
time.utc,latitude,longitude,ellipsoidHt,error.m,positionSource
```

### photos.csv

```text
photo.id,record.id,photo.file,date.time,notes
```

---

## PWA Requirements

For full PWA functionality, the app must be served from either:

```text
https://
```

or:

```text
localhost
```

Do not test full PWA behavior from:

```text
file:///
```

because service workers, installability, geolocation, and persistent offline behavior may not work correctly.

---

## Local Testing

From inside the `Point_V1f_PWA` folder, run:

```bash
python3 -m http.server 8080
```

Then open:

```text
http://localhost:8080
```

---

## Demo Mode

To run in demo mode, append `?demo` to the URL:

```text
http://localhost:8080/?demo
```

Demo mode provides simulated GNSS and heading behavior for interface testing.

Important:

- Demo positions are blocked from being saved as real survey points.
- Demo mode is for interface testing only.

---

## Deployment Options

Recommended HTTPS hosting options include:

- GitHub Pages
- Netlify
- Vercel
- Institutional HTTPS server

---

## GitHub Pages Deployment

1. Create a repository.
2. Add the V1f PWA files to the repository root or a project folder.
3. Confirm these files are present:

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
```

4. Enable GitHub Pages in repository settings.
5. Open the published HTTPS URL.
6. Test installability and offline behavior.

---

## Service Worker Notes

The service worker file should be named:

```text
sw.js
```

V1f should use a V1f-specific cache name, for example:

```javascript
const CACHE_NAME = "point-v1f-pwa-cache-v1";
```

When updating the app in future versions, increment the cache name to force browsers to refresh cached files.

Example:

```javascript
const CACHE_NAME = "point-v1g-pwa-cache-v1";
```

---

## Field Testing Checklist

Before field deployment, test the following:

### Install and Launch

- Manifest loads correctly.
- App installs to home screen.
- App opens in standalone mode.
- Theme color displays correctly.

### GNSS

- Browser prompts for location permission.
- Current location updates.
- GNSS error displays correctly.
- Stale fix warning appears when appropriate.
- Low-accuracy prompt appears above the configured threshold.

### Records

- Project and username selection works.
- New project and new username fields appear when needed.
- Artifact type buttons save records.
- Records page opens from Home and Survey.
- Search, type filter, and date filter work.
- Notes save correctly.

### Tracking

- Tracking starts when survey begins.
- Sticky tracking button appears on Survey page.
- Tracking can be toggled on and off.
- Tracking points export in `tracking.csv`.

### Photos

- Camera/photo input opens.
- Photos attach to records.
- Photos persist after reload.
- Photos appear in ZIP export.

### Relocate

- Relocate page opens from record detail.
- Distance to target updates.
- Bearing to target displays.
- Projectile point graphic remains fixed toward the top of the display.
- `MN` dial rotates as the user physically rotates.
- Compass permissions are handled gracefully.

### Export

- ZIP export works.
- `records.csv` is present.
- `photos.csv` is present.
- `tracking.csv` is present.
- Photo files are included in the `photos/` folder.

### Offline

- App reloads offline after first successful online load.
- Main interface loads while offline.
- Local records remain available.
- Export continues to work offline if all required local files are cached.

---

## Known Browser Considerations

### iOS Safari

- Use **Add to Home Screen** for standalone installation.
- Device orientation and compass behavior may require explicit user interaction.
- Motion/orientation permissions may need to be granted manually.

### Android Chrome

- PWA installation prompt may appear automatically after eligibility checks.
- Compass behavior depends on device sensors and browser support.

### Desktop Browsers

- Geolocation may work, but compass heading is usually unavailable.
- Use demo mode for interface testing.

---

## Future Versioning Recommendation

For future updates, preserve the V1f baseline unless intentionally changing data structures.

Recommended prompt pattern:

```text
From the V1f baseline, make the following updates without altering storage keys, CSV schemas, GNSS logic, ZIP export behavior, IndexedDB photo storage, or relocation math unless explicitly requested.
```

---

## License / Project Note

Point is intended as an open archaeology site survey tool for field documentation, teaching, and research workflows.
