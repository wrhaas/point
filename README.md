# Point V1t

Point is a mobile-oriented progressive web app for open archaeology siteless survey, associated with the Forager Archaeology Lab. It records geolocated observations, photos, and optional survey track points in browser-managed local storage.

## Release status

This README describes the V1t implementation shown in the accompanying conversation. Previous checks primarily checked for source-text patterns; they do **not** establish browser compatibility, successful execution, or absence of regressions. Validate the actual deployed build before field use. The complete deployment assets, service worker, manifest, and phone behavior have not been independently tested as a bundle.

## Deployment files

Keep this structure on an HTTPS host (localhost is suitable for development):

```text
Point/
├── index.html
├── sw.js
├── manifest.webmanifest
├── jszip.min.js
├── WMPcompass.png
├── fal_logo.png
├── icons/
│   ├── icon-192.png
│   ├── icon-512.png
│   └── maskable-512.png
└── mapLibre/
    ├── maplibre-gl.css
    └── maplibre-gl.mjs
```

Include any additional files required by your chosen MapLibre distribution. The source imports `./mapLibre/maplibre-gl.mjs`, loads `jszip.min.js`, and registers `./sw.js`. Serve JavaScript modules with an appropriate JavaScript MIME type and the manifest as JSON or `application/manifest+json`. Opening the HTML directly as a local file is not a supported deployment method.

The manifest should reference the three icons under `./icons/`, with `maskable-512.png` declared for `purpose: "maskable"`. Icon images and dependency libraries must be supplied separately.

## Start a survey

1. Open Point online initially and allow location access.
2. Select or create a project and username on Home.
3. Review the checklist: airplane mode, Point visible, screen unlocked, regular data exports, and battery level.
4. Tap **survey** and wait for a fresh location fix.
5. Tap an observation type to record a point.

Available types are lithic, ceramic, faunal, metal, glass, groundstone, tar, feature, and other. Glass uses a downward-pointing triangle; faunal uses a white icon. Record-button taps request a short vibration where supported. Vibration is not confirmation that a record was saved: check the app message and Records list.

A position must be real and fresh (no more than 10 seconds old). Reported horizontal accuracy above 5 metres triggers a confirmation dialog. Demo positions cannot be saved as observation records. Reported accuracy is an estimate, not a guarantee of archaeological mapping precision.

## Installation guidance

When opened outside a detected app display mode, V1t displays installation instructions until the user presses **close**. The instructions cover Android Chrome browser-menu installation and iPhone Safari **Share → Add to Home Screen**. Actual menu labels vary by browser and OS version.

Detection uses launch/display-mode indicators, including `navigator.standalone` on iOS. It cannot reliably determine whether an installation exists elsewhere when Point is opened in a normal browser tab. Installation does not guarantee offline availability, uninterrupted tracking, persistent storage, or a permanently active wake lock.

## Navigation and coordinates

Bottom navigation provides Home, Survey, Records, Map, Relocate, and Settings. Horizontal page swipes are implemented with guards for map interaction and active dialogs. Non-home pages show the active project and username.

Settings offers UTM or latitude/longitude (labelled polar grid) and metres or feet for display. Survey shows **WGS 84 UTM Zone <zone>** in UTM mode and **WGS 84** in latitude/longitude mode. Elevation is labelled ellipsoid height; it is not a verified orthometric or mean-sea-level height.

**Coordinate caution:** the displayed UTM eastings and northings in the shown V1t source are rounded metre values, but the unit suffix follows the display-unit setting. Verify and correct the feet display before relying on it. The UTM conversion also requires validation for zone boundaries, exceptional zones, and high-latitude locations.

## Tracking

Tracking starts **off** and is disabled for the `miscellaneous` project. Select a named project and toggle tracking deliberately. While active, Point attempts to log a fresh position every 5 seconds and requests a screen wake lock where available. The active button includes **Keep Point visible and screen unlocked.**

Keep Point in the foreground and the phone unlocked. Browser timers, location updates, and wake locks can be suspended by backgrounding, screen locking, power-saving settings, or OS resource management. Installation does not remove these limits. Test airplane-mode location behavior on each target phone before fieldwork.

## Records and photos

Use Records to search and filter observations by type or local date. Open a record to review coordinates, edit notes, attach photos, or relocate it. Photos support thumbnail and full-screen viewing. Large images may be resized/compressed before storage; do not assume the app preserves an archival original.

Record deletion requires confirmation and attempts to remove associated photos. Project deletion requires confirmation and removes project records, tracks, photos, and metadata. The default `miscellaneous` project is protected from project deletion. Export and verify a backup before deleting anything.

## Maps

MapLibre displays OpenTopoMap or Esri World Imagery raster tiles, record markers, and current position. The initial extent is based on project records, with a user-location/default-location fallback when no records exist.

The **Tracks Off / Tracks On** control toggles project track points. Tracks default to hidden and use orange circles with a 4-pixel radius and no outline. The V1t layout aims to fit the map between the header and bottom navigation; verify this on actual phones, including landscape orientation and browser-toolbar changes.

### Offline maps

Offline map availability depends on the separately deployed `sw.js`, successful tile caching, provider permissions, and browser storage retention. The HTML alone does not implement offline tile persistence.

Previously viewed tiles may be available if cached; unviewed areas and zoom levels generally are not. Do not assume a viewed area has complete offline coverage. Check both basemaps and intended zoom levels offline before departure. Browser storage eviction can remove cached tiles. Respect tile-provider attribution, licensing, and usage rules; do not bulk-download tiles without permission.

## Relocation

Relocate shows target distance, bearing, a compass pointer, and true/magnetic north indicators. The app captures its first position fix and attempts a NOAA declination lookup, falling back to a saved value or an unavailable message.

A cached declination may belong to another place or date. Heading sensors vary across devices, and true/magnetic reference handling needs independent validation. Use relocation as an aid, not a sole navigation or precision-survey instrument.

## Export and import

Home and Records provide project export. JSZip is required for export/import. The project export ZIP includes:

```text
records.csv
photos.csv
tracking.csv
projectMetadata.txt
<project>.point
photos/
```

The native `.point` file is a ZIP bundle containing `project.json` and photo files. Import accepts native bundles, export archives containing a nested `.point`, and supported legacy JSON project data. Records are deduplicated by record ID and tracks by project/time keys; this is not a full conflict-resolution system. Imports may be partially applied if an error occurs, so back up first.

Observation records contain UTC `date.time` and local-offset `date.time.local` timestamps. Record displays and date filters use local timestamps. Tracking export uses `time.utc`. Photo metadata uses UTC `date.time`.

After export, locate the downloaded archive, check its contents, and keep a copy outside the phone/browser. Test importing it into a separate test environment before relying on it as a backup.

## Storage and privacy

Records, settings, identities, metadata, and track points use `localStorage` keys under `point.*.v4`. Photos normally use IndexedDB `PointDB_v1`, version 2, with a local-storage fallback.

Storage is tied to the browser and site origin. Private browsing, clearing site data, quota limits, device loss, and browser eviction can cause loss. This is not a cloud-sync system. Do not change origin or clear storage without a verified export.

Map requests disclose requested geographic tile areas to map providers; NOAA requests include startup latitude and longitude. Project exports contain precise locations, usernames, notes, photos, and device metadata. Protect sensitive archaeological site information and share only with authorized recipients. Local app storage is not an application-level encrypted vault.

## V1t changes

- Home survey checklist with bold emphasis and a battery check.
- Removed the timed Home-exit reminder screen.
- Split the Home subtitle into two lines.
- Added a manually dismissed installation guidance dialog.
- Added glass observations and removed Survey-page export.
- Set the faunal icon to white.
- Updated map viewport layout.
- Added datum/projection labels to the Survey readout.

## Pre-field acceptance checklist

- [ ] Confirm the deployed JavaScript parses and starts without console errors.
- [ ] Check all dependencies, manifest icons, and service-worker installation.
- [ ] Exercise every navigation tab, swipe gesture, and dialog.
- [ ] Verify Home text, installation-dialog behavior, and immediate Home exits.
- [ ] Record every type, including glass; verify vibration support separately.
- [ ] Check low-accuracy confirmation and denied-location behavior.
- [ ] Validate coordinates, unit labels, datum labels, and elevation against trusted references.
- [ ] Test map fit on small screens, landscape, and changing browser toolbars.
- [ ] Test tracking off/on, wake-lock interruption, and airplane mode on each phone.
- [ ] Test cached maps offline, including a cold app restart.
- [ ] Attach photos, save notes, export, and restore a complete test project.
- [ ] Test deletion and storage-failure paths using disposable data.
- [ ] Independently validate compass headings and relocation bearings.

Do not treat earlier source-string checks as field acceptance testing.

## Credits and licensing

Forager Archaeology Lab: https://www.foragerarchaeology.org

Mapping dependencies include MapLibre GL JS, OpenTopoMap, OpenStreetMap contributors, and Esri imagery providers. ZIP handling uses JSZip. Preserve applicable third-party notices and map attributions. No application license was supplied with this README; obtain the maintainer’s terms before redistribution.
