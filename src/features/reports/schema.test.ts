import { describe, expect, it } from "vitest";
import { createReportSchema } from "./schema";

const valid = {
  title: "Pothole on Main Road",
  description: "A deep pothole has opened up near the taxi rank.",
  category: "potholes",
  suburb: " Observatory ",
  lat: "-33.9249",
  lng: "18.4241",
};

describe("createReportSchema", () => {
  it("accepts a good report and tidies it", () => {
    const parsed = createReportSchema.parse(valid);
    expect(parsed.suburb).toBe("Observatory");
    expect(parsed.lat).toBeCloseTo(-33.9249);
  });

  it("turns an empty suburb into null", () => {
    expect(createReportSchema.parse({ ...valid, suburb: "  " }).suburb).toBeNull();
  });

  it("rejects short titles and descriptions", () => {
    expect(createReportSchema.safeParse({ ...valid, title: "Hi" }).success).toBe(false);
    expect(createReportSchema.safeParse({ ...valid, description: "Too short" }).success).toBe(false);
  });

  it("asks for a map pin when the location is missing or not a number", () => {
    expect(createReportSchema.safeParse({ ...valid, lat: "", lng: "" }).success).toBe(false);
    expect(createReportSchema.safeParse({ ...valid, lat: "abc" }).success).toBe(false);
  });

  it("rejects locations outside South Africa", () => {
    expect(createReportSchema.safeParse({ ...valid, lat: "51.5", lng: "-0.12" }).success).toBe(false);
  });
});
