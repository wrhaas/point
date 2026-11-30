/*
  Point V1n MapLibre ES Module Loader

  Purpose:
  - Loads modern MapLibre GL JS v5+ / v6+ from ./mapLibre/maplibre-gl.mjs
  - Exposes the module as window.maplibregl for the existing Point V1n map code
  - Dispatches readiness/error events so index.html can initialize the map after async loading

  Expected directory structure:

  Point-V1n/
  ├── index.html
  ├── gl.js
  └── mapLibre/
      ├── maplibre-gl.mjs
      └── maplibre-gl.css

  Recommended index.html usage:

  <link rel="stylesheet" href="mapLibre/maplibre-gl.css" />
  <script type="module" src="gl.js"></script>

  Service worker cache note:
  Add ./gl.js to the app-shell cache list in sw.js.
*/

const state = window.__pointMapLibreState = window.__pointMapLibreState || {
  status: "loading",
  source: null,
  error: null,
  startedAt: new Date().toISOString()
};

async function loadMapLibre(){
  if(window.maplibregl){
    state.status = "ready";
    state.source = "preexisting-global";
    window.dispatchEvent(new CustomEvent("point:maplibre-ready", {
      detail: { source: state.source }
    }));
    return window.maplibregl;
  }

  state.status = "loading";
  state.source = "./mapLibre/maplibre-gl.mjs";

  try{
    const mod = await import("./mapLibre/maplibre-gl.mjs");

    /*
      MapLibre's export shape may vary by packaging/version. This defensive
      bridge supports both default exports and namespace-style exports.
    */
    const lib = mod.default || mod;

    if(!lib || typeof lib.Map !== "function"){
      throw new Error("MapLibre module loaded, but no Map constructor was found.");
    }

    window.maplibregl = lib;
    state.status = "ready";
    state.source = "official-es-module";
    state.error = null;
    state.readyAt = new Date().toISOString();

    window.dispatchEvent(new CustomEvent("point:maplibre-ready", {
      detail: {
        source: state.source,
        version: lib.version || null
      }
    }));

    return lib;
  }catch(error){
    console.error("[Point] Failed to load MapLibre ES module from ./mapLibre/maplibre-gl.mjs", error);

    state.status = "error";
    state.error = String(error && error.message ? error.message : error);
    state.failedAt = new Date().toISOString();

    window.dispatchEvent(new CustomEvent("point:maplibre-error", {
      detail: {
        source: "./mapLibre/maplibre-gl.mjs",
        error
      }
    }));

    return null;
  }
}

/* Start loading immediately when this module is evaluated. */
loadMapLibre();

/* Optional named export for diagnostics or future direct imports. */
export { loadMapLibre };
