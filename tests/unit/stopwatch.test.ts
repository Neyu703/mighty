import { describe, expect, it } from "vitest";
import { measured, msUntilEnd, shownSeconds, type Stopwatch } from "../../src/core/stopwatch";

const up: Stopwatch = { entryId: "e", setId: "s", startedAt: 10_000, goal: null };
const down: Stopwatch = { ...up, goal: 60 };

describe("set stopwatch", () => {
  it("counts up from the start timestamp, however long the page slept", () => {
    expect(measured(up, 10_999)).toBe(0);
    expect(shownSeconds(up, 100_000)).toBe(90);
    expect(msUntilEnd(up, 100_000)).toBeNull();
  });

  it("counts down and stops at the goal", () => {
    expect([shownSeconds(down, 10_000), shownSeconds(down, 35_500)]).toEqual([60, 35]);
    expect([shownSeconds(down, 500_000), measured(down, 500_000)]).toEqual([0, 60]);
    expect([msUntilEnd(down, 40_000), msUntilEnd(down, 500_000)]).toEqual([30_000, 0]);
  });

  it("does not go negative when the clock was set back", () => {
    expect(measured(up, 0)).toBe(0);
  });
});
