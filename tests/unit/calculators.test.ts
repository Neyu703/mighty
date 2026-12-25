import { describe, expect, it } from "vitest";
import { heartRateZones, maxHeartRate, oneRepMax, predictTime } from "../../src/core/health/training";

describe("training calculators", () => {
  it("estimates a one-rep max with three formulas", () => {
    expect(oneRepMax(100, 5)).toEqual({
      epley: expect.closeTo(116.667, 3),
      brzycki: expect.closeTo(112.5),
      lombardi: expect.closeTo(117.462, 3),
    });
  });

  it("refuses reps outside 1 to 30 and missing weight", () => {
    for (const [weight, reps] of [
      [0, 5],
      [100, 0],
      [100, 31],
      [100, 2.5],
    ] as const) {
      expect(oneRepMax(weight, reps)).toBeNull();
    }
  });

  it("builds zones with and without a resting rate", () => {
    expect(maxHeartRate(30)).toBe(190);
    expect(maxHeartRate(0)).toBeNull();
    expect(heartRateZones(190, 0)[0]).toEqual([95, 114]);
    expect(heartRateZones(190, 60)[4]).toEqual([177, 190]);
  });

  it("predicts other distances", () => {
    expect(predictTime(5, 1500, 10)).toBeCloseTo(3127.5, 0);
    expect(predictTime(0, 1500, 10)).toBeNull();
  });
});
