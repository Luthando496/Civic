import { describe, expect, it } from "vitest";
import { pinBounds, pinsToGeoJson, statusGroup, type MapPin } from "./pins";

const pin = (over: Partial<MapPin> = {}): MapPin => ({
  id: "1",
  code: "CP-1001",
  title: "Pothole",
  categoryName: "Potholes",
  status: "submitted",
  suburb: null,
  lat: -33.9,
  lng: 18.4,
  ...over,
});

describe("statusGroup", () => {
  it("groups every status", () => {
    expect(statusGroup("submitted")).toBe("open");
    expect(statusGroup("under_review")).toBe("open");
    expect(statusGroup("community_confirmed")).toBe("open");
    expect(statusGroup("reopened")).toBe("open");
    expect(statusGroup("acknowledged")).toBe("progress");
    expect(statusGroup("in_progress")).toBe("progress");
    expect(statusGroup("resolved")).toBe("resolved");
  });
});

describe("pinsToGeoJson", () => {
  it("puts longitude before latitude", () => {
    const [feature] = pinsToGeoJson([pin()]).features;
    expect(feature.geometry.coordinates).toEqual([18.4, -33.9]);
    expect(feature.properties.group).toBe("open");
    expect(feature.properties.suburb).toBe("");
  });
});

describe("pinBounds", () => {
  it("is null with no pins", () => expect(pinBounds([])).toBeNull());
  it("wraps all pins", () => {
    expect(pinBounds([pin({ lat: -26, lng: 28 }), pin({ lat: -34, lng: 18 })])).toEqual([18, -34, 28, -26]);
  });
});
