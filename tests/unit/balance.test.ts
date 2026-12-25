import { describe, expect, it } from "vitest";
import { balancesOf } from "../../src/core/insights";
import { BALANCES, MUSCLE_GROUPS } from "../../src/data/insights";
import { MUSCLES } from "../../src/data/muscles";

describe("muscle balance", () => {
  it("names the side that gets too few sets", () => {
    const [push, legs] = balancesOf([
      { muscle: "chest", sets: 10 },
      { muscle: "lats", sets: 4 },
      { muscle: "quads", sets: 8 },
    ]);
    expect(push).toMatchObject({ sets: [10, 4], lacking: "pull" });
    expect(push!.share).toBeCloseTo(10 / 14);
    expect(legs).toMatchObject({ pair: ["upper", "lower"], sets: [14, 8], lacking: null });
  });

  it("handles one empty side and empty spans", () => {
    expect(balancesOf([{ muscle: "biceps", sets: 3 }]).map((item) => item.lacking)).toEqual(["push", "lower"]);
    expect(balancesOf([{ muscle: "abs", sets: 3 }])).toEqual([]);
    expect(balancesOf([])).toEqual([]);
  });

  it("maps only known muscles", () => {
    expect(BALANCES.length).toBeGreaterThan(0);
    expect(
      Object.values(MUSCLE_GROUPS)
        .flat()
        .every((muscle) => MUSCLES.includes(muscle)),
    ).toBe(true);
  });
});
