/** Pure helpers for the map: no browser or database needed, so they are easy to test. */
import type { ReportStatus } from "@/features/status/rules";

/** A report as the map needs it. The position is public by design (see docs/PRODUCT_BRIEF.md). */
export type MapPin = {
  id: string;
  code: string;
  title: string;
  categoryName: string;
  status: ReportStatus;
  suburb: string | null;
  lat: number;
  lng: number;
};

/** Three groups are enough to read a map at a glance; the popup gives the exact status. */
export type StatusGroup = "open" | "progress" | "resolved";

export const GROUP_LABELS: Record<StatusGroup, string> = {
  open: "Open: waiting for action",
  progress: "In progress",
  resolved: "Resolved",
};

/** Dark enough to stand out on the light map. The legend also uses text, not colour alone. */
export const GROUP_COLOURS: Record<StatusGroup, string> = {
  open: "#b45309",
  progress: "#0f5f73",
  resolved: "#15803d",
};

export function statusGroup(status: ReportStatus): StatusGroup {
  switch (status) {
    case "resolved":
      return "resolved";
    case "acknowledged":
    case "in_progress":
      return "progress";
    default:
      return "open";
  }
}

/** The GeoJSON MapLibre draws. Longitude comes first in GeoJSON. */
export function pinsToGeoJson(pins: MapPin[]) {
  return {
    type: "FeatureCollection" as const,
    features: pins.map((pin) => ({
      type: "Feature" as const,
      geometry: { type: "Point" as const, coordinates: [pin.lng, pin.lat] },
      properties: {
        id: pin.id,
        code: pin.code,
        title: pin.title,
        category: pin.categoryName,
        status: pin.status,
        suburb: pin.suburb ?? "",
        group: statusGroup(pin.status),
      },
    })),
  };
}

/** [west, south, east, north], or null when there is nothing to show. */
export function pinBounds(pins: MapPin[]): [number, number, number, number] | null {
  if (pins.length === 0) return null;
  let west = Infinity;
  let south = Infinity;
  let east = -Infinity;
  let north = -Infinity;
  for (const { lat, lng } of pins) {
    west = Math.min(west, lng);
    east = Math.max(east, lng);
    south = Math.min(south, lat);
    north = Math.max(north, lat);
  }
  return [west, south, east, north];
}
