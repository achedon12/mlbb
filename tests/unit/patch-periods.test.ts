import { describe, expect, it } from "vitest";
import { patchPeriods } from "@/lib/trends";

const history = {
  start: "2026-10-01",
  winRate: [50, 51, null, 52, 48, 47, 49],
  pickRate: [1, 1, null, 1.5, 0.5, 0.5, 0.5],
  banRate: [2, 2, null, 2, 4, 4, 4],
  measuredSince: "2026-10-03",
};

describe("patchPeriods", () => {
  const patches = [
    { version: "1.0", date: "2026-09-01" },
    { version: "1.2", date: "2026-10-05" },
    { version: "1.1", date: "2026-09-20" },
    { version: "2.0", date: "2026-12-01" },
  ];

  it("averages each patch the history covers, newest first, skipping missing days", () => {
    expect(patchPeriods(history, patches, [{ version: "1.2", type: "nerf" }])).toEqual([
      { version: "1.2", from: "2026-10-05", to: "2026-10-07", days: 3, winRate: 48, pickRate: 0.5, banRate: 4, weekly: false, type: "nerf", adjusted: true },
      { version: "1.1", from: "2026-10-01", to: "2026-10-04", days: 3, winRate: 51, pickRate: 1.17, banRate: 2, weekly: true, type: null, adjusted: false },
    ]);
  });

  it("returns nothing without history", () => {
    expect(patchPeriods(null, patches)).toEqual([]);
    expect(patchPeriods({ ...history, winRate: [] }, patches)).toEqual([]);
  });
});
