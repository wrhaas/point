# Point V1e PWA

**Point V1e PWA** is an open archaeology site survey app for recording archaeological survey points, GNSS/UTM coordinates, photos, notes, and tracking data in the field.

This version is based on the V1d baseline with targeted V1e updates.

---

## Required Project Files

Your deployed PWA folder should contain:

```text
Point_V1e_PWA/
  index.html
  manifest.webmanifest
  sw.js
  jszip.min.js
  WMPcompass.png
  fal_logo.png
  icons/
    icon-192.png
    icon-512.png
```

Optional but recommended:

```text
  icons/
    maskable-512.png
```

---

## Core Files

### `index.html`

Main Point V1e application file.

Includes:

- Home screen
- Survey screen
- Records review screen
- Record detail screen
- Relocation screen
- Settings screen
- GNSS recording
- UTM conversion
- Photo attachment support
- Tracking support
- ZIP export support

### `manifest.webmanifest`

PWA manifest file used by browsers to install the app to a home screen.

Expected path in `index.html`:

```html
<link rel="manifest" href="manifest.webmanifest">
```

### `sw.js`

Service worker for offline caching and installed-app behavior.

Expected registration in `index.html`:

```javascript
navigator.serviceWorker.register("./sw.js")
```

### `jszip.min.js`

Local ZIP library used for project export.

Expected path in `index.html`:

```html
<script src="jszip.min.js"></script>
```

### `WMPcompass.png`

Projectile-point image used for app branding and/or relocation pointer imagery.

### `fal_logo.png`

Forager Archaeology Lab footer logo.

---

## V1e Changes from V1d

Point V1e applies the following updates to the V1d baseline:

1. Removed sample projects and usernames from the Home screen defaults while preserving project/user creation functionality.
2. Changed the Home screen button text from `start survey` to `survey`.
3. Changed the Home subtitle to:

```text
open archaeology site survey app
```

4. Renamed the former project page reference to Survey for UI/code reference purposes while preserving functionality.
5. Removed `ellipsoidHt.error.m` recordings from storage/export logic.
6. Removed the standalone GNSS error line from the Survey location display and appended error to the UTM line using `+/-`.
7. Removed the Fix age line from the Survey location display while retaining GNSS freshness checks internally.
8. Made the Records page export button sticky.
9. Removed magnetic declination functionality from settings and relocation calculations.
10. Applied the V1e first-run fix so project/user text inputs automatically show when no saved project or username exists.

---

## Data Export

The app exports a ZIP archive containing project data.

Typical exported files:

```text
records.csv
photos.csv
tracking.csv
photos/
  [attached image files]
```

### Records CSV

V1e removes ellipsoid height error fields. The records export should preserve core point data including:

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

### Tracking CSV

V1e tracking data should preserve GNSS track points without ellipsoid height error fields.

### Photos CSV

Photo manifest fields:

```text
photo.id
record.id
photo.file
date.time
notes
```

---

## GitHub Pages Deployment

### 1. Create a GitHub repository

Recommended repository name:

```text
Point_V1e_PWA
```

### 2. Upload files

Upload the required files at the root of the repository:

```text
index.html
manifest.webmanifest
sw.js
jszip.min.js
WMPcompass.png
fal_logo.png
icons/
```

Do not place `index.html` inside a nested folder unless you intentionally configure GitHub Pages to serve from that folder.

Correct:

```text
Point_V1e_PWA/
  index.html
```

Incorrect:

```text
Point_V1e_PWA/
  Point_V1e_PWA/
    index.html
```

### 3. Enable GitHub Pages

In the repository:

1. Go to **Settings**.
2. Select **Pages**.
3. Set source to **Deploy from a branch**.
4. Choose branch:

```text
main
```

5. Choose folder:

```text
/root
```

6. Save.

Your published URL should look like:

```text
https://yourusername.github.io/Point_V1e_PWA/
```

---

## Local Testing

Service workers require HTTPS or localhost.

To test locally, run this from the project folder:

```bash
python3 -m http.server 8080
```

Then open:

```text
http://localhost:8080
```

Do not rely on opening the file directly with:

```text
file:///...
```

That will not fully test PWA behavior.

---

## Mobile Installation

### iPhone / Safari

1. Open the GitHub Pages URL in Safari.
2. Tap the Share button.
3. Choose **Add to Home Screen**.
4. Name the app `Point`.
5. Launch it from the home screen.

### Android / Chrome

1. Open the GitHub Pages URL in Chrome.
2. Tap the three-dot menu.
3. Choose **Install app** or **Add to Home screen**.
4. Launch it from the home screen.

---

## Field Testing Checklist

Before using Point V1e for real field collection, test the following:

- App loads from HTTPS.
- App installs to home screen.
- App opens in standalone mode.
- New project input appears on first launch when no projects exist.
- New username input appears on first launch when no usernames exist.
- Survey button opens the Survey page.
- GNSS coordinates populate outdoors.
- UTM coordinates display with `+/-` error on the same line.
- Fix age line is not visible on the Survey page.
- Standalone GNSS error line is not visible on the Survey page.
- A test record can be saved.
- Notes can be edited and saved.
- Photos can be attached to a record.
- Records page export button remains sticky while scrolling.
- ZIP export downloads successfully.
- Exported CSV files open correctly.
- App loads after switching to airplane mode once it has been cached.
- Relocation screen responds to compass/device orientation.

---

## Updating the PWA

When you update `index.html`, `sw.js`, `manifest.webmanifest`, or any cached asset, increment the service worker cache name in `sw.js`.

Example:

```javascript
const CACHE_NAME = "point-v1e-pwa-cache-v2";
```

Then commit the updated file to GitHub and reload the app online before testing offline again.

---

## Troubleshooting

### App shows old code after updating

Likely cause: service worker cache.

Fix:

1. Increment the cache version in `sw.js`.
2. Reload the app online.
3. If needed, remove the installed PWA and reinstall.
4. Clear site data in the browser.

### PWA does not install

Check that:

- Site is served over HTTPS.
- `manifest.webmanifest` loads successfully.
- `sw.js` registers successfully.
- Icon files exist at the paths listed in the manifest.

### ZIP export fails

Check that:

- `jszip.min.js` is present at the project root.
- `index.html` references it as `jszip.min.js`.
- Browser console does not show `JSZip is not defined`.

### Images do not load

Check exact case-sensitive filenames:

```text
WMPcompass.png
fal_logo.png
```

GitHub Pages is case-sensitive.

---

## Recommended Repository Name

```text
Point_V1e_PWA
```

Recommended GitHub Pages URL pattern:

```text
https://yourusername.github.io/Point_V1e_PWA/
```

---

## Version

```text
Point V1e PWA
```

Baseline:

```text
Point V1d PWA
```

Updated for clean first-run project/user creation, simplified survey display, removed declination, removed ellipsoid height error fields, and improved Records page export access.
