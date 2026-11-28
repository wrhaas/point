# Point V1d PWA

**Point V1d PWA** is a lightweight archaeological survey recording app designed for field use. It records artifact observations, GNSS position data, tracking data, notes, and photos, then exports project data as CSV files inside a ZIP archive.

This version is packaged as a Progressive Web App (PWA), so it can be installed on supported mobile devices and used offline after the app shell has been cached.

---

## Folder Structure

Your project folder should look like this:

```text
Point_V1d_PWA/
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
```

### Required Files

| File | Purpose |
|---|---|
| `index.html` | Main Point V1d PWA application |
| `manifest.webmanifest` | PWA installation metadata |
| `sw.js` | Service worker for offline caching |
| `jszip.min.js` | Local ZIP export library |
| `WMPcompass.png` | Projectile-point logo and relocation pointer asset |
| `fal_logo.png` | Forager Archaeology Lab footer logo |
| `icons/icon-192.png` | 192 x 192 app icon |
| `icons/icon-512.png` | 512 x 512 app icon |
| `icons/maskable-512.png` | Maskable app icon for Android launchers |

---

## Core Features

Point V1d PWA includes:

- Archaeological point recording by artifact category
- Project and username assignment
- GNSS position recording
- UTM coordinate calculation
- Device-reported `ellipsoidHt`
- `ellipsoidHt.error.m` field
- `error.m` field for horizontal GNSS error
- `positionSource` field for records and tracking data
- Blocking of point saving when position data are simulated/demo sourced
- Tracking data logging after survey start
- Tracking defaults to off until **start survey** is pressed
- IndexedDB photo storage
- ZIP export containing:
  - `records.csv`
  - `photos.csv`
  - `tracking.csv`
  - `photos/` directory with attached image files
- Relocation tool using bearing, distance, heading, and magnetic declination
- Magnetic declination setting, east-positive
- PWA install support
- Offline app-shell caching

---

## Data Export

When you select **export data**, the app creates a ZIP archive for the active project.

The ZIP contains:

```text
records.csv
photos.csv
tracking.csv
photos/
```

### Numeric CSV Formatting

Numeric values are exported without quotation marks. Text fields are quoted and escaped as standard CSV text.

Missing elevation-related values are reported as:

```text
NA
```

### Key Data Fields

`records.csv` includes fields such as:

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
ellipsoidHt.error.m
error.m
positionSource
date.time
notes
```

`tracking.csv` includes fields such as:

```text
time.utc
latitude
longitude
ellipsoidHt
ellipsoidHt.error.m
error.m
positionSource
```

---

## PWA Installation Requirements

To function as a PWA, the app must be served from either:

```text
https://
```

or:

```text
localhost
```

It will not fully function as a PWA when opened directly from the filesystem using:

```text
file:///
```

This is because service workers, install prompts, persistent offline caching, and geolocation require a secure browser context.

---

## Local Testing

From inside the `Point_V1d_PWA` directory, run:

```bash
python3 -m http.server 8080
```

Then open:

```text
http://localhost:8080
```

If your system uses `python` instead of `python3`, use:

```bash
python -m http.server 8080
```

---

## Creating a ZIP Package

From the directory that contains `Point_V1d_PWA`, run:

### macOS / Linux

```bash
zip -r Point_V1d_PWA.zip Point_V1d_PWA
```

### Windows PowerShell

```powershell
Compress-Archive -Path .\Point_V1d_PWA -DestinationPath .\Point_V1d_PWA.zip -Force
```

---

## Offline Use Notes

The service worker caches the core app shell:

- `index.html`
- `manifest.webmanifest`
- `sw.js`
- `jszip.min.js`
- `WMPcompass.png`
- `fal_logo.png`
- app icons

After the app has loaded successfully once over HTTPS or localhost, the app shell should be available offline.

Important: GNSS, camera access, device orientation, and downloads may vary by browser and operating system. Test on the actual field devices before deployment.

---

## Updating the App

When you update core files, especially `index.html`, `sw.js`, `manifest.webmanifest`, icons, or app assets, update the cache name in `sw.js`.

For example:

```javascript
const CACHE_NAME = "point-v1d-pwa-cache-v2";
```

Changing the cache name forces the service worker to create a new cache and remove the old one during activation.

---

## Deployment Options

Good hosting options include:

- GitHub Pages
- Netlify
- Vercel
- Institutional HTTPS server
- Localhost for development and field-device testing

If deploying to GitHub Pages in a repository subfolder, confirm that `manifest.webmanifest` uses the correct `id`, `start_url`, and `scope` values.

Current recommended manifest values for a portable folder deployment:

```json
{
  "id": "./",
  "start_url": "./index.html",
  "scope": "./"
}
```

---

## Field Testing Checklist

Before using Point V1d PWA for production field recording, test the following on each field device.

### General App Test

- [ ] App loads from HTTPS or localhost
- [ ] Projectile point image loads correctly
- [ ] Forager Archaeology Lab logo loads correctly
- [ ] Project selector works
- [ ] Username selector works
- [ ] New project can be created
- [ ] New username can be created
- [ ] **start survey** opens the Survey screen

### GNSS Test

- [ ] Browser requests location permission
- [ ] GNSS position appears
- [ ] UTM zone, easting, and northing appear
- [ ] `ellipsoidHt` displays or reports `NA`
- [ ] `ellipsoidHt.error.m` displays or reports `NA`
- [ ] `error.m` displays correctly
- [ ] Stale fixes are not accepted for new point saves
- [ ] Demo/simulated positions are blocked from point saving

### Tracking Test

- [ ] Tracking is off when the app first opens
- [ ] Tracking turns on only after **start survey** is pressed
- [ ] Tracking button can turn tracking on and off
- [ ] `tracking.csv` contains tracking rows only for the active project
- [ ] `positionSource` appears in tracking export

### Record Test

- [ ] Artifact category buttons save records
- [ ] Low-accuracy warning appears when expected
- [ ] Records appear in the Review screen
- [ ] Search works
- [ ] Type filter works
- [ ] Date filter works
- [ ] Notes can be saved
- [ ] `positionSource` appears in record detail and export

### Photo Test

- [ ] Photo attachment opens camera or file picker
- [ ] Photo saves to IndexedDB
- [ ] Photo thumbnails display after save
- [ ] Photos persist after reload
- [ ] Photos appear inside exported ZIP under `photos/`
- [ ] `photos.csv` references exported photo filenames

### Relocate Test

- [ ] Relocate opens from a saved record
- [ ] Distance to target updates
- [ ] Bearing to target updates
- [ ] Device heading permission is requested where required
- [ ] Magnetic declination setting affects pointer direction
- [ ] Pointer uses current GNSS error and target GNSS error for visual tolerance

### PWA Test

- [ ] Manifest loads in browser developer tools
- [ ] Service worker registers successfully
- [ ] App is installable where supported
- [ ] App can be added to home screen on mobile
- [ ] App opens in standalone mode
- [ ] App reloads while offline
- [ ] ZIP export works while offline

---

## Known Platform Considerations

### iOS / Safari

- Device orientation and compass behavior may require explicit user permission.
- PWA installation uses **Share > Add to Home Screen**.
- Download and ZIP behavior may vary by iOS version.
- IndexedDB persistence should be tested under real field-use conditions.

### Android / Chrome

- PWA install prompts are generally better supported.
- `deviceorientationabsolute` support varies by device.
- Magnetic heading may still require field validation.

### Desktop Browsers

- GNSS is often unavailable or approximate.
- Camera capture behavior depends on hardware and permissions.
- Good for interface testing, but not sufficient for field validation.

---

## Asset Notes

The primary app icon and relocation pointer use `WMPcompass.png`, a tan projectile point image against a dark background.

Recommended app-icon composition:

```text
512 x 512 canvas
#11100d background
projectile point centered
18–22% padding on all sides
```

For `maskable-512.png`, keep generous padding so the point tip and base are not cropped by Android adaptive icon masks.

---

## Version

```text
Point V1d PWA
```

This README corresponds to the PWA version of Point V1d.
