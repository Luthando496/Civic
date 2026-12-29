import { describe, expect, it } from "vitest";
import { parseOverview } from "./overview";

describe("parseOverview", () => {
  it("fills in statuses the database left out with zero", () => {
    const overview = parseOverview({
      total: 3,
      by_status: { submitted: 2, resolved: 1 },
      pending_photos: 4,
      open_flags: 0,
      last_7_days: 3,
      by_category: [{ name: "Water", count: 3 }],
      by_area: [{ area: "Not given", count: 3 }],
    });
    expect(overview.byStatus.submitted).toBe(2);
    expect(overview.byStatus.under_review).toBe(0);
    expect(overview.pendingPhotos).toBe(4);
    expect(overview.byCategory[0].name).toBe("Water");
  });

  it("refuses an answer in the wrong shape", () => {
    expect(() => parseOverview({ total: "many" })).toThrow();
  });
});
