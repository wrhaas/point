# Point V1u

Open archaeology · siteless survey

Point is a browser-based field survey application for recording archaeological observations, photographs, and survey tracks. Its single-page interface includes Home, Survey, Records, Map, Relocate, and Settings.

**Release status:** V1u has received source inspection, not complete browser or device validation. Installation detection needs correction/configuration, and the Android import picker change needs testing on the affected phone. Do not interpret this README as field-deployment certification.

## V1u changes

- Revised Home checklist with a bold Checklist heading and four bullets.
- Removed the checklist’s separate bordered/background sub-box.
- Added an asynchronous installed-related-app check alongside installed launch-mode checks.
- Added `.point`, `.zip`, and `.json` extensions and archive/document MIME types to the project import input. The project input has no camera capture attribute.

The displayed checklist is:

**Checklist**

- Select a project and username to start survey.
- **Airplane mode** to maximize battery life.
- Keep **screen unlocked** and **Point visible** for proper tracking.
- **Export** data regularly.

## Deployment

Serve the application over HTTPS, or localhost for development. Opening `index.html` directly as a local file is not a supported substitute: service workers and browser sensor APIs have secure-context and permission requirements.

Preserve these relative paths:

```text
index.html
sw.js
manifest.webmanifest
jszip.min.js
WMPcompass.png
fal_logo.png
icons/
  icon-192.png
  icon-512.png
  maskable-512.png
mapLibre/
  maplibre-gl.css
  maplibre-gl.mjs
```

Supply all runtime dependencies required by your MapLibre distribution. JSZip must be available for project import and export. The HTML registers `./sw.js`, links `manifest.webmanifest`, and dynamically imports `./mapLibre/maplibre-gl.mjs`.

For a local desktop smoke test with Python installed, run from the application directory:

```sh
python -m http.server 8000
```

Open `http://localhost:8000/`. A phone accessing a computer’s plain HTTP LAN address is not equivalent to localhost on that phone; use HTTPS for mobile testing.

## Installation and permissions

Open Point in a supported mobile browser and use its installation or Add to Home Screen control. Menu wording differs by browser and OS. Launching from the installed icon should use standalone mode where supported.

Allow location access. Camera access is needed when taking photographs; heading/orientation permissions may require a user gesture and platform-specific approval. Haptic feedback is optional and depends on browser support.

### Known installation-detection limitation

V1u checks display modes, `navigator.standalone`, an Android app referrer, and `navigator.getInstalledRelatedApps()` when available. It opens the installation guide if these checks do not report installation.

The accompanying manifest does **not** declare a `related_applications` self-reference for Point. Therefore, the API branch is not fully configured to detect Point installed from a browser tab. API failure or lack of support is also treated as not installed, even though the actual status may be unknown. Any returned related app currently counts as installed, rather than explicitly matching Point. Fullscreen mode and Android app referrers are not definitive installation proof.

**Result:** the guide can appear in a normal browser tab even if Point is installed. A universally reliable installed/not-installed test is not available across all browsers. The guide remains open until the user closes it.

## Field workflow

1. Select or create a project and username on Home.
2. Review power, visibility, and backup needs before starting.
3. Open Survey and wait for a fresh location fix. Check the displayed accuracy before recording.
4. Tap an observation type: lithic, ceramic, faunal, metal, glass, groundstone, tar, feature, or other.
5. Review records, add notes/photos as appropriate, and inspect their positions on Map.
6. Enable tracking deliberately if required; it starts off by default.
7. Export regularly and verify the downloaded archive outside the app.

The Survey grid includes a Records shortcut. Glass uses a downward triangle; faunal uses a white icon. Supported devices receive a short vibration on observation-button presses. A vibration alone is not proof that a record was saved—check Records.

## Coordinates, accuracy, and time

- Survey identifies the positional datum as **WGS 84**.
- UTM mode includes the zone, such as `WGS 84 UTM Zone 13N`; the geographic/polar display identifies `WGS 84`.
- Horizontal position and reported uncertainty are shown together.
- Elevation is labeled ellipsoid height, not automatically orthometric elevation or height above mean sea level. Vertical measurements may be unavailable or unreliable on a given device.
- Browser geolocation accuracy is a device/browser estimate, not a guarantee of survey-grade precision. Do not assume it is a one-standard-deviation uncertainty.
- Records include UTC and device-local timestamps; local values depend on the device clock and timezone settings.
- Settings provide position-format and unit controls. Validate coordinate/unit output against known reference positions before field use.

## Tracking and screen visibility

Tracking is off initially and is disabled for the miscellaneous project. With tracking enabled, Point attempts to log fresh available fixes at five-second intervals and requests a Screen Wake Lock where supported.

Keep **Point visible** and the **screen unlocked**. Timers, location updates, and wake locks can be delayed, suspended, denied, or released by the browser/OS. Installation does not guarantee background recording or permanent wake locks. The logging interval is a target, not a guaranteed sampling rate.

Airplane mode may reduce power use but disables network-dependent functions unless connectivity is separately restored. GNSS availability in airplane mode varies by device. Confirm location operation, cached maps, and required downloads before disconnecting.

## Maps and offline use

Map uses MapLibre with OpenTopoMap and Esri World Imagery basemaps. It attempts to fit the active project’s records, with a fallback when records are absent. A Tracks control toggles bright-orange track dots; tracks are hidden by default.

The companion service worker is still labeled V1t and should be reviewed as part of deployment:

- App navigation uses stale-while-revalidate; other same-origin assets use cache-first handling.
- Recognized OpenTopoMap and Esri imagery tiles use cache-first handling with background refresh when old.
- Provider caches are separate, capped at 1,200 tiles each, and are not tied to the app version.
- Only successfully cached, previously viewed tiles are available offline. Every zoom level requires its own tiles.
- CORS failures, cache eviction, missing assets, or storage pressure can prevent offline availability.
- Declination network requests are not made offline-capable by tile caching.

Load the app online, allow the service worker to activate, reload, then view the actual survey area at every needed zoom on each basemap. Test again with networking disabled. Do not assume an entire region has been downloaded. Respect each provider’s usage, attribution, and offline-caching terms; this is not a bulk map downloader.

A newly deployed HTML file can initially be hidden by a cached older version. The companion worker does not force immediate activation; close all Point windows as needed for an update, then verify the loaded version. Export data before troubleshooting storage. Avoid clearing site data, which can delete survey records and photos.

## Relocate and compass

Relocate displays information for a target and compass indicators for true and magnetic north. Point captures an opening position and attempts a NOAA declination lookup with a cached fallback.

Heading sensors and declination availability vary. Nearby metal and electronics can affect compass readings. Cached declination may be inappropriate for a new location or date; inspect its source/date. Verify navigation independently and do not rely on Point as a safety-critical navigation instrument.

## Local storage and data safety

Records, settings, projects, project metadata, and tracks use versioned localStorage keys. Photos use IndexedDB (`PointDB_v1`, database version 2), with fallback handling in the application.

Data belongs to the current browser profile and origin (scheme, host, and port). It is not automatically synchronized to a server or another device. Changes of browser, origin, or browsing mode can expose a different storage area. Clearing browser/site data, private-session termination, storage eviction, device loss, or storage exhaustion can cause data loss.

Installation and service-worker caching are **not backups**. Keep verified exports in a separate location. Sensitive archaeological locations and photos should be handled under project access and retention policies. The app’s local storage and ZIP exports should not be assumed encrypted.

## Export

Use **export data** on Home for the active project. The downloaded `<project>_export.zip` contains:

```text
records.csv
photos.csv
tracking.csv
projectMetadata.txt
<project>.point
photos/
```

Names are sanitized for filenames. The native `.point` file is a ZIP-based bundle containing `project.json` and associated photo files.

`records.csv` includes record ID, project, username, type, latitude/longitude, UTM coordinates, ellipsoid height, positional error, position source, UTC time (`date.time`), local time (`date.time.local`), and notes. Photo and tracking CSVs provide their corresponding metadata.

After export, confirm that the archive exists, opens, and contains the expected record counts and photos. Test a round-trip import on a separate test profile before relying on it for backups.

## Import

1. Download or copy a trusted `.point` project file onto the phone, for example into Downloads.
2. Tap **import project** on Home.
3. Choose Files/Browse if offered, locate the file, and select it.
4. Confirm the resulting project and inspect its records, photos, and tracks.

The importer supports a native ZIP-based `.point` bundle, an export ZIP containing a nested `.point`, and supported legacy JSON project data. A bare CSV is not a native project bundle. Import merges data; it is not a documented full-database replacement or an atomic restore. Back up existing data first. Do not assume repeated import is harmless without checking merge behavior.

### Android picker limitation

The project input explicitly allows `.point`, `.zip`, `.json`, and relevant MIME types and has no `capture` attribute. Its click is triggered directly by the import button. This is appropriate file-input markup, but `accept` is only a browser selection hint: it cannot force a specific Android document picker or guarantee the original camera/photos-only issue is fixed.

If only media sources appear:

- Look for Files, Browse, or a storage-provider menu.
- Compare a normal Chrome tab with the installed app.
- Confirm the device’s file/document provider is enabled and Chrome is current.
- Try the original export ZIP containing the `.point` bundle.
- Record phone model, Android version, Chrome version, and whether the issue occurs in both launch modes.

Do not change the project input to `image/*` or add camera capture behavior.

## Deletion

Records and projects have confirmation dialogs. Project deletion is intended to remove its associated records, photos, tracks, and metadata. Export and verify a backup first. There is no documented undo/recycle bin. Verify deletion behavior in a disposable test project rather than with irreplaceable field data.

## Demo mode

Append `?demo` to the application URL to invoke its simulated-position mode. Use a separate test profile/project and keep simulated data out of real survey datasets.

## Known QC findings

1. Installation detection is incomplete as described above; a browser-tab launch may show an unnecessary installation guide.
2. The browser title, normal version badge, and exported metadata text still say **V1t**, while the native bundle version and demo badge identify **V1u**.
3. The companion `sw.js` retains its V1t app-cache identifier.
4. Android document selection and import are not confirmed fixed by source inspection alone.
5. No full JavaScript execution, visual/mobile layout test, or complete regression suite was performed during the preceding QC review. Text-presence assertions are not functional tests.

This README documents these limitations; it does not modify `index.html`, `manifest.webmanifest`, or `sw.js`.

## Pre-field acceptance checklist

- [ ] Verify HTTPS deployment and all local dependencies/icons.
- [ ] Confirm which HTML version is actually loaded, accounting for service-worker caching and stale labels.
- [ ] Test launch and installation-guide behavior before and after installation, in both browser and standalone modes.
- [ ] Create a disposable project/user; record every observation type and attach a photo.
- [ ] Validate geographic/UTM positions, units, datum labels, and UTC/local timestamps against known references.
- [ ] Test tracking on/off, screen visibility, permission denial, and location loss; confirm actual saved track points.
- [ ] Confirm Map fits the target phone without page scrolling and its controls remain accessible.
- [ ] Verify both basemaps online and previously viewed coverage offline at required zoom levels.
- [ ] Export, open the archive, and round-trip import records/photos/tracks on a separate test profile.
- [ ] Reproduce the Android picker test on the affected device.
- [ ] Test record/project deletion only with disposable data.
- [ ] Keep a separate verified backup and a non-app contingency for field recording/navigation.
