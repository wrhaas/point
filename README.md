# Point V1f PWA

**Point V1f** is an offline-capable archaeological survey Progressive Web App (PWA) for field recording. It supports project/user setup, rapid artifact recording, GNSS coordinates, UTM conversion, tracking, photo attachment, record review, relocation guidance, and ZIP export.

Point is designed for mobile field use on Android Chrome and iPhone Safari, with deployment through GitHub Pages or any HTTPS static host.

---

## V1f Summary

V1f includes the following core updates:

- Home page is used to establish the active **project** and **username**.
- The field recording page is named **Survey**.
- Recording an artifact keeps the user on the Survey page for rapid continuous recording.
- Settings displays project and username as read-only values.
- Relocate compass uses **magnetic north**, labeled `MN`.
- The projectile point image, `WMPcompass.png`, is used as the relocate pointer.
- Declination utility and related true-north correction logic are removed.
- Photos are stored as binary blobs in IndexedDB for better Android compatibility.
- ZIP export includes CSV files and attached photos.
- PWA files are configured for GitHub Pages-friendly relative paths.

---

## Expected File Structure

```text
Point_V1f_PWA/
  index.html
  manifest.webmanifest
  sw.js
  jszip.min.js
  WMPcompass.png
  fal_logo.png
  pointLogo.png
  README.md
  icons/
    icon-192.png
    icon-512.png
    maskable-512.png
```

If `pointLogo.png` is not used in your current `index.html` or `sw.js`, it may be removed from the project and from the service worker cache list.

---

## Required Files

### `index.html`

Main application file. Contains the app UI, survey workflow, record storage logic, GNSS handling, photo handling, relocate compass, CSV generation, and ZIP export calls.

### `manifest.webmanifest`

PWA manifest file. Defines the app name, start URL, scope, display mode, theme colors, and icons.

### `sw.js`

Service worker. Handles app-shell caching and offline fallback behavior.

### `jszip.min.js`

ZIP-generation library or lightweight JSZip-compatible helper used by export functions.

### `WMPcompass.png`

Projectile-point image used as the relocate pointer and app visual identity.

### `fal_logo.png`

Forager Archaeology Lab logo shown in the app footer or branding areas.

### `icons/`

PWA install icons. These must be actual square PNG images at the stated sizes.

---

## GitHub Pages Deployment

1. Create or open the GitHub repository for the app.
2. Upload the contents of `Point_V1f_PWA/` to the repository root, or to the branch/folder used by GitHub Pages.
3. In GitHub, go to:

```text
Settings → Pages
```

4. Select the deployment branch and folder.
5. Save the Pages configuration.
6. Wait for the deployment to complete.
7. Open the published URL over HTTPS.

For a repository named `point` under user `wrhaas`, the GitHub Pages URL will usually be:

```text
https://wrhaas.github.io/point/
```

---

## Important Path Requirements

The app is designed to use relative paths, which are compatible with GitHub Pages subdirectory deployment.

Expected references:

```html
<link rel="manifest" href="manifest.webmanifest">
<script src="jszip.min.js"></script>
```

Expected service worker registration:

```javascript
navigator.serviceWorker.register("./sw.js");
```

Expected manifest paths:

```json
"start_url": "./index.html",
"scope": "./"
```

Do not change these to root-relative paths such as `/index.html` unless the app is hosted at the domain root.

---

## PWA Installation Testing

### Android Chrome

1. Open the deployed app URL in Chrome.
2. Confirm the app loads online.
3. Open Chrome menu.
4. Select **Install app** or **Add to Home screen**.
5. Launch the installed app from the home screen.
6. Confirm it opens in standalone mode.

### iPhone Safari

1. Open the deployed app URL in Safari.
2. Tap the Share button.
3. Select **Add to Home Screen**.
4. Launch the app from the home screen.
5. Confirm it opens as a standalone web app.

Note: iOS support for PWA features differs from Android. Always test camera, GNSS, orientation, offline launch, and export directly on the intended field devices.

---

## Offline Testing Checklist

Before field use, complete this test on each target device:

1. Load the app online.
2. Wait a few seconds for the service worker to install.
3. Reload once while still online.
4. Create a test project and username.
5. Start Survey.
6. Save at least one test artifact.
7. Attach at least one photo.
8. Export project data as ZIP.
9. Turn off Wi-Fi and cellular data.
10. Close the app completely.
11. Reopen the installed app.
12. Confirm the app shell loads offline.
13. Confirm records are still present.
14. Confirm photo thumbnails load.
15. Confirm ZIP export still works.

Do not begin field recording until this test passes.

---

## Service Worker Cache Notes

The V1f service worker uses a versioned cache name similar to:

```javascript
const CACHE_NAME = "point-v1f-pwa-cache-v1";
```

When updating any app-shell file, increment the cache version, for example:

```javascript
const CACHE_NAME = "point-v1f-pwa-cache-v2";
```

This helps devices detect and install the new version.

The app shell should include only files that actually exist in the project folder. If the service worker caches a missing file, installation can fail.

---

## Survey Workflow

1. On the Home page, select or create a project.
2. Select or create a username.
3. Tap `survey`.
4. On the Survey page, tap one of the artifact/type buttons.
5. The record is saved immediately.
6. The app stays on the Survey page for rapid continuous recording.
7. Use Records/Review to inspect, edit, photograph, relocate, or export records.

---

## Artifact Type Buttons

The Survey page supports eight artifact/type categories:

```text
lithic
ceramic
faunal
metal
groundstone
TAR
feature
other
```

Visible button text may be lowercase for UI consistency, but preserve the intended data value for `TAR` if the code stores it as uppercase.

---

## Settings Behavior

In V1f, project and username are established only on the Home page.

The Settings page should display these values as read-only:

```text
project
username
```

The Settings page may still allow changes to preferences such as:

```text
position format
units
```

Do not add duplicate project or username selectors to Settings.

---

## Relocate Compass Behavior

The relocate compass uses magnetic north directly.

Expected behavior:

- The compass north label is `MN`.
- The dial rotates according to device heading.
- The projectile point image points toward the selected target record.
- No declination utility is used.
- No NOAA declination lookup is used.
- No true-north correction is applied.

If orientation is unavailable, the pointer may fall back to a north-referenced display and should show an explanatory status message.

---

## Photo Storage Notes

V1f stores photos as binary blobs in IndexedDB rather than base64 strings in localStorage.

This improves reliability on Android Chrome and reduces localStorage quota problems.

Expected behavior:

1. Camera opens.
2. User takes a photo.
3. User confirms the photo.
4. App saves the photo blob to IndexedDB.
5. App saves photo metadata linked to the record.
6. Thumbnail appears on the record detail screen.
7. ZIP export includes the image file.

If photo save fails, check the browser console and look for errors such as:

```text
DataError
QuotaExceededError
NotFoundError
SecurityError
```

---

## ZIP Export Contents

The project ZIP export should include:

```text
project_records.csv
project_photos.csv
project_tracking.csv
photos/
  recordid_01.jpg
  recordid_02.jpg
```

Filenames may include the current project name as a prefix.

The ZIP export depends on `jszip.min.js`. Confirm that this file is present and loaded before testing export.

---

## Data Storage

Point V1f stores data locally in the browser. Depending on implementation details, data may use:

- `localStorage` for records, settings, projects, usernames, and tracking metadata.
- `IndexedDB` for photo blobs.

Browser site-data clearing will delete locally stored records and photos.

Always export project data before:

- clearing browser storage,
- uninstalling the PWA,
- changing devices,
- performing major app updates,
- beginning risky troubleshooting.

---

## Known Field-Use Recommendations

Before field deployment:

- Test on the exact phones or tablets that will be used.
- Test both online and offline.
- Test photo capture in bright outdoor conditions.
- Test GNSS accuracy under expected field conditions.
- Test the relocate compass while walking toward a known point.
- Export a ZIP and inspect the CSV and photo contents on a computer.
- Keep a paper or alternate backup workflow during early field trials.

---

## Troubleshooting

### App does not install

Check:

- Site is served over HTTPS.
- `manifest.webmanifest` loads without error.
- `sw.js` loads without error.
- Icon files exist and are valid PNGs.
- Browser console has no manifest or service-worker errors.

### Offline mode fails

Check:

- All files listed in `APP_SHELL` exist.
- Service worker cache name was incremented after updates.
- App was loaded online at least once before going offline.
- Browser storage was not cleared.

### ZIP export fails

Check:

- `jszip.min.js` is present.
- The script tag loads before export code runs.
- Photos exist in IndexedDB.
- Console does not show `JSZip is not defined`.

### Photo save fails on Android

Check:

- IndexedDB is available.
- The photo database schema uses out-of-line keys or a valid key path.
- The selected record can be restored after camera return.
- The browser has not exhausted storage quota.

### Relocate pointer seems wrong

Check:

- Device orientation permission has been granted if required.
- Phone compass is calibrated.
- Device heading is updating.
- You are not testing indoors near metal or magnets.
- The target record has valid coordinates.

---

## Packaging as a ZIP

From the directory containing `Point_V1f_PWA`, run:

### macOS / Linux

```bash
zip -r Point_V1f_PWA.zip Point_V1f_PWA
```

### Windows PowerShell

```powershell
Compress-Archive -Path .\Point_V1f_PWA -DestinationPath .\Point_V1f_PWA.zip -Force
```

---

## Version

```text
Point V1f
```

Recommended deployment label:

```text
point-v1f
```
