import { describe, expect, it } from "vitest";
import { parseAnalytics } from "./analytics";

const sample = {
  total: 5,
  unresolved: 4,
  weekly: [{ week: "2026-12-21", count: 5 }],
  by_category: [{ name: "Water", total: 5, unresolved: 4 }],
  by_area: [{ area: "Soweto", count: 5 }],
  by_status: [{ status: "submitted", count: 4 }, { status: "resolved", count: 1 }, { status: "mystery", count: 9 }],
  unresolved_age: { under_7_days: 3, days_7_to_30: 1, days_30_to_90: 0, over_90_days: 0 },
  recurring: [{ category: "Water", area: "Soweto", count: 2, unresolved: 2 }],
  median_days_to_resolve: null,
  resolved_count: 0,
};

describe("parseAnalytics", () => {
  it("labels statuses and drops ones the app does not know", () => {
    const a = parseAnalytics(sample);
    expect(a.byStatus.map((s) => s.label)).toEqual(["Submitted", "Resolved"]);
    expect(a.unresolvedAge).toHaveLength(4);
    expect(a.medianDaysToResolve).toBeNull();
  });

  it("refuses an answer in the wrong shape", () => {
    expect(() => parseAnalytics({ ...sample, total: "lots" })).toThrow();
  });
});
