import { describe, expect, it } from "vitest";
import type { BodyNumbers } from "../../src/core/health/composition";
import { dailyEnergy, energyForChange, macrosOf, restingEnergy, waterNeed } from "../../src/core/health/energy";

const man: BodyNumbers = {
  sex: "male",
  age: 30,
  heightCm: 180,
  weightKg: 80,
  neckCm: 0,
  waistCm: 0,
  hipsCm: 0,
  bodyFat: 20,
};

describe("energy", () => {
  it("matches the published formulas", () => {
    expect(restingEnergy(man)).toEqual({
      mifflin: 1780,
      harris: expect.closeTo(1853.632, 3),
      katch: expect.closeTo(1752.4),
    });
    const woman = restingEnergy({ ...man, sex: "female" });
    expect(woman.mifflin).toBe(1614);
    expect(woman.harris).toBeCloseTo(1615.093, 3);
  });

  it("applies activity and weekly change", () => {
    expect(dailyEnergy(man, "sedentary", "mifflin")).toBeCloseTo(2136);
    expect(energyForChange(2500, -0.5)).toBeCloseTo(1950);
  });

  it("splits macros and never goes below zero carbohydrates", () => {
    expect(macrosOf(2500, 80, 1.8, 0.25)).toEqual({
      protein: 144,
      fat: expect.closeTo(69.444, 3),
      carbs: expect.closeTo(324.75),
    });
    expect(macrosOf(500, 100, 2.2, 0.35).carbs).toBe(0);
    expect(waterNeed(80)).toBeCloseTo(2.8);
  });

  it("gives no number for missing input", () => {
    const nothing = { ...man, age: 0, weightKg: 0, bodyFat: 0 };
    expect(restingEnergy(nothing)).toEqual({ mifflin: null, harris: null, katch: null });
    expect(dailyEnergy(nothing, "moderate", "katch")).toBeNull();
  });
});
