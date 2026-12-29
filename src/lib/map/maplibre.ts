/**
 * Shared MapLibre setup for every map in the app.
 *
 * MapLibre needs the browser, so call `loadMapLibre()` from an effect, never
 * during render. Tiles come from OpenFreeMap, which needs no account or key.
 */
export const MAP_STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";
export const SOUTH_AFRICA_CENTRE: [number, number] = [24.5, -29.0]; // [lng, lat]
export const SOUTH_AFRICA_ZOOM = 4.5;

export async function loadMapLibre() {
  const maplibre = await import("maplibre-gl");
  // The worker file is served from /public (see scripts/copy-maplibre-worker.mjs),
  // because the bundler breaks MapLibre's own lookup for it.
  maplibre.setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");
  return maplibre;
}
