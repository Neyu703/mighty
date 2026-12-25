import { describe, expect, it } from "vitest";
import { upgradeSettings } from "../../src/core/settings";
import { targetOf, withTarget } from "../../src/settings/insights";

describe("weekly set targets", () => {
  it("keeps the ends in order and can go back to the default", () => {
    const low = withTarget({}, "chest", 0, 24);
    expect(targetOf(low, "chest")).toEqual([24, 24]);
    expect(targetOf(withTarget(low, "chest", 1, 6.4), "chest")).toEqual([6, 6]);
    expect(targetOf(withTarget(low, "chest", 1, 30), "chest")).toEqual([24, 30]);
    expect(targetOf(withTarget(low, "chest", 0, null), "chest")).toEqual([10, 20]);
  });

  it("drops stored ranges that make no sense", () => {
    const stored = { chest: [4, 8], lats: [9, 3], abs: [1], tail: [1, 2], calves: [1.5, 3] };
    expect(upgradeSettings({ setTargets: stored as never }).setTargets).toEqual({ chest: [4, 8] });
    expect(upgradeSettings({ setTargets: 5 as never }).setTargets).toEqual({});
  });
});
