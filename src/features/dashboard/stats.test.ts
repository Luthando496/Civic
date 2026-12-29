import { describe, expect, it } from "vitest";
import { summarise } from "./stats";

describe("summarise", () => {
  it("is all zeros with no reports", () => {
    expect(summarise([])).toEqual({
      total: 0, open: 0, inProgress: 0, resolved: 0, rejected: 0, confirmationsReceived: 0,
    });
  });

  it("counts each status group and adds up confirmations", () => {
    const stats = summarise([
      { status: "submitted", confirmationCount: 1 },
      { status: "reopened", confirmationCount: 0 },
      { status: "community_confirmed", confirmationCount: 3 },
      { status: "in_progress", confirmationCount: 2 },
      { status: "acknowledged", confirmationCount: 0 },
      { status: "resolved", confirmationCount: 4 },
      { status: "rejected", confirmationCount: 0 },
    ]);
    expect(stats).toEqual({
      total: 7, open: 3, inProgress: 2, resolved: 1, rejected: 1, confirmationsReceived: 10,
    });
  });
});
