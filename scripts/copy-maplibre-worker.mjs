// MapLibre runs its heavy work in a Web Worker. It normally finds the worker
// file next to itself, but the bundler moves its code, so the lookup fails
// ("Worker failed to load"). We serve the worker file from /public instead and
// tell MapLibre where it is (see location-picker.tsx).
//
// This runs after `npm install`, so the copied file always matches the
// installed version. The copy is git-ignored.
import { cpSync, existsSync, mkdirSync } from "node:fs";

const from = "node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs";
const toDir = "public/maplibre";

if (existsSync(from)) {
  mkdirSync(toDir, { recursive: true });
  cpSync(from, `${toDir}/maplibre-gl-worker.mjs`);
  console.log("Copied the MapLibre worker to public/maplibre/");
}
