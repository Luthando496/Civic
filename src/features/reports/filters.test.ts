import { describe, expect, it } from "vitest";
import { matchesFilters, paginate, parseReportFilters } from "./filters";
import { listReports } from "./queries";
import type { Report } from "./types";

const report: Report = {
  id: "1",
  code: "T-1",
  title: "Burst pipe",
  description: "",
  category: { slug: "water-sanitation", name: "Water and Sanitation" },
  suburb: "Example Park",
  status: "submitted",
  confirmationCount: 0,
  photoCount: 0,
  createdAt: "2026-12-01T00:00:00Z",
};

describe("parseReportFilters", () => {
  it("uses safe defaults for missing or invalid values", () => {
    expect(parseReportFilters({ status: "hacked", page: "-2" })).toEqual({
      q: "",
      category: "",
      status: "",
      page: 1,
    });
  });

  it("trims the search and takes the first repeated value", () => {
    const filters = parseReportFilters({ q: ["  pipe  ", "x"], status: "resolved" });
    expect(filters.q).toBe("pipe");
    expect(filters.status).toBe("resolved");
  });
});

describe("matchesFilters", () => {
  it("searches title and suburb without caring about case", () => {
    expect(matchesFilters(report, parseReportFilters({ q: "PIPE" }))).toBe(true);
    expect(matchesFilters(report, parseReportFilters({ q: "example" }))).toBe(true);
    expect(matchesFilters(report, parseReportFilters({ q: "pothole" }))).toBe(false);
  });

  it("requires every chosen filter to match", () => {
    const filters = parseReportFilters({ category: "water-sanitation", status: "resolved" });
    expect(matchesFilters(report, filters)).toBe(false);
  });
});

describe("paginate", () => {
  it("clamps a page number that is too high to the last page", () => {
    expect(paginate([1, 2, 3], 9, 2)).toEqual({
      items: [3],
      page: 2,
      pageCount: 2,
      total: 3,
    });
  });
});

describe("listReports", () => {
  it("never lists rejected reports, even when asked for them", async () => {
    const result = await listReports(parseReportFilters({ status: "rejected" }));
    expect(result.total).toBe(0);
  });
});
