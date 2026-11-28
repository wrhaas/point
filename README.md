# Point V1g PWA

**Point V1g** is a mobile-first Progressive Web App for archaeological field survey. It records point observations, GNSS coordinates, notes, photos, tracking data, and relocation information directly in the browser.

Point V1g builds on the V1f baseline while preserving the existing data structures and core app behavior.

## Package Contents

A complete V1g deployment package should include:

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

## Core Features

- Mobile-first archaeological point recording
- Default project support using `miscellaneous`
- Project and username selection on startup
- Local browser storage using LocalStorage and IndexedDB
- Record types:
  - lithic
  - ceramic
  - faunal
  - metal
  - groundstone
  - TAR
  - feature
  - other
- GNSS coordinate recording through browser geolocation
- WGS84 latitude/longitude capture
- UTM coordinate conversion
- Ellipsoid height recording when available from the device
- Horizontal GNSS error recording
- Photo attachment through device camera or photo picker
- ZIP export containing:
  - `records.csv`
  - `photos.csv`
  - `tracking.csv`
  - `/photos/` image folder
- Offline-capable PWA structure using `manifest.webmanifest` and `sw.js`
- Relocation view using the projectile point graphic as a target-direction pointer
- Sticky tracking control on the Survey page
- Universal navigation menu with shortcuts to major pages

## V1g Updates from the V1f Baseline

V1g applies the following requested updates while retaining the V1f baseline functionality:

1. **Default Project**

   A default project named:

   ```text
   miscellaneous
   ```

   is available for new installs or empty project lists.

2. **Settings Page Back Button Removed**

   The Settings page no longer uses a dedicated back button. Navigation is handled through the universal navigation menu and other page controls.

3. **Universal Navigation Button**

   A navigation button appears in the top-right interface area and provides shortcuts to:

   - Home
   - Records
   - Relocate
   - Settings

   Depending on the final V1g interface state, additional app shortcuts such as Survey may also be available.

4. **Tracking Persistence Improvements**

   V1g attempts to keep tracking active during field use by using browser-supported mechanisms such as active geolocation watching and screen wake-lock behavior where available.

   Important limitation: mobile operating systems and browsers may still throttle, pause, or stop JavaScript execution when the app is backgrounded, the screen locks, the device sleeps, or battery-saver policies activate. True background GNSS logging is not fully guaranteed in ordinary browser PWAs.

5. **Relocate Functionality Revised**

   The relocation display is intended to calculate the bearing from the user's current real-time GNSS position to the selected target record and rotate the projectile point graphic so that its top points toward the target relative to the top of the phone.

   The intended relocation model is:

   ```text
   target bearing = forward azimuth from current GNSS position to target record position
   pointer angle = target bearing - device heading
   ```

   When the point graphic is aligned with the top of the phone, the user should be facing the shortest path toward the target object.

## Compass and GNSS Orientation Guidance

For pedestrian artifact relocation, the app should use two different kinds of location/orientation information:

### GNSS Position

Use GNSS/geolocation to determine:

- the user's current latitude and longitude,
- the selected record's stored latitude and longitude,
- the bearing from the current position to the target,
- the distance to the target.

### Device Compass / Magnetometer

Use the phone's internal compass / magnetometer / orientation sensors to determine the direction the top of the phone is facing.

This is generally preferable for pedestrian relocation because:

- GNSS course-over-ground only estimates movement direction, not where the phone is pointing.
- GNSS heading becomes unreliable when the user is stationary, walking slowly, or pivoting in place.
- A surveyor often needs to stand still and turn toward a target; this requires compass/orientation data, not movement-derived heading.

### Serial / External GNSS Heading

External GNSS devices can provide excellent position accuracy. However, a single-antenna GNSS receiver normally provides heading only from movement direction, not device orientation. That heading is useful while walking steadily but unreliable when stationary.

Dual-antenna GNSS systems can provide true heading, but that requires specialized hardware and is outside the assumptions of a normal phone-based PWA.

### Practical Recommendation

For Point V1g relocation:

- Use **GNSS/geolocation** for current position and target bearing.
- Use the **device compass/orientation sensor** for the direction the phone is facing.
- Treat GNSS course-over-ground as a secondary fallback only when compass/orientation data is unavailable and the user is moving steadily.

## Installation / Deployment

1. Place all package files in the same web directory.
2. Ensure `index.html` references:

   ```html
   <link rel="manifest" href="manifest.webmanifest">
   <script src="jszip.min.js"></script>
   ```

3. Ensure the service worker is registered in `index.html` as:

   ```javascript
   navigator.serviceWorker.register("./sw.js")
   ```

4. Serve the app over HTTPS or from `localhost`.

Browser geolocation, device orientation permissions, camera access, installability, and service-worker registration generally require a secure context. Opening the file directly with `file://` may prevent key PWA features from working.

## Required Assets

### `WMPcompass.png`

Used as the main Point logo and relocation pointer graphic. The image is a tan projectile point with dark flake-pattern markings on a dark/black background.

### `fal_logo.png`

Used for Forager Archaeology Lab footer branding.

### Icons

The PWA manifest expects these icons:

```text
icons/icon-192.png
icons/icon-512.png
icons/maskable-512.png
```

## Data Storage

Point V1g continues to use the V1f/V4 browser storage structure.

### LocalStorage Keys

```text
point.records.v4
point.projects.v4
point.usernames.v4
point.settings.v4
point.track.v4
```

### IndexedDB

Photo blobs are stored in:

```text
Database: PointDB_v1
Object store: photos
```

## CSV Export Schemas

Point V1g preserves the V1f export schema for compatibility.

### `records.csv`

```text
record.id,project,username,type,latitude,longitude,UTM.zone,UTM.east,UTM.north,ellipsoidHt,error.m,positionSource,date.time,notes
```

### `photos.csv`

```text
photo.id,record.id,photo.file,date.time,notes
```

### `tracking.csv`

```text
time.utc,latitude,longitude,ellipsoidHt,error.m,positionSource
```

## Offline / PWA Notes

The service worker should cache the V1g app shell for offline loading. If you update any app files, update the cache name in `sw.js` so browsers fetch the new version instead of serving an older cached build.

Example:

```javascript
const CACHE_NAME = "point-v1g-pwa-cache-v2";
```

## Recommended Field Workflow

1. Open the app from the installed PWA icon or secure hosted URL.
2. Select the project, or use the default `miscellaneous` project.
3. Select or create the username.
4. Tap **survey**.
5. Wait for an acceptable GNSS fix.
6. Tap a record type to save a point.
7. Add notes and photos from the Records view as needed.
8. Keep tracking on during active survey.
9. Use Records to select a target for relocation.
10. Use the Relocate view with the phone held consistently so the top edge represents the facing direction.
11. Export the project ZIP at the end of the field session.
12. Verify exported CSVs and photos before clearing browser data or changing devices.

## Important Cautions

- Data is stored locally in the browser. Clearing site data, uninstalling the browser/PWA, or switching devices may remove local records and photos.
- Export frequently during fieldwork.
- Test the app on the intended field device before production use.
- Background tracking in a browser PWA is limited by the mobile operating system and browser.
- Relocation accuracy is constrained by current GNSS error, original record GNSS error, compass calibration, phone orientation, magnetic interference, and environmental conditions.
- Keep the phone away from magnets, vehicle dashboards, metal tools, and other sources of magnetic interference when using compass-based relocation.

## Version

```text
Point V1g PWA
```
