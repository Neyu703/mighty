import { describe, expect, it } from "vitest";
import { planWeight, type PlanInput } from "../../src/core/health/planner";
import { DEFAULT_SETTINGS, upgradeSettings, type Settings } from "../../src/core/settings";

const input: PlanInput = {
  sex: "male",
  heightCm: 180,
  currentKg: 80,
  goalKg: 75,
  kgPerWeek: 0.5,
  needAt: (kg) => 1000 + kg * 20,
  now: 0,
};

describe("weight plan", () => {
  it("steps down week by week and ends at maintenance", () => {
    const plan = planWeight(input)!;
    expect(plan.weeks).toBe(10);
    expect(plan.points[0]).toEqual({ time: 0, weightKg: 80, kcal: 2050 });
    expect(plan.points.at(-1)).toEqual({ time: 10 * 7 * 86_400_000, weightKg: 75, kcal: 2500 });
    expect(plan).toMatchObject({ belowMinimum: false, underweight: false });
  });

  it("warns about too little energy and an underweight goal", () => {
    const plan = planWeight({ ...input, goalKg: 55, kgPerWeek: 1 })!;
    expect(plan).toMatchObject({ belowMinimum: true, underweight: true });
  });

  it("needs no week at the goal and no plan without input", () => {
    expect(planWeight({ ...input, goalKg: 80 })!.weeks).toBe(0);
    expect(planWeight({ ...input, goalKg: 0 })).toBeNull();
  });

  it("keeps only a usable stored goal", () => {
    const stored = (goalKg: unknown) => upgradeSettings({ goalKg } as Partial<Settings>).goalKg;
    expect(stored(72.5)).toBe(72.5);
    expect(stored(-1)).toBe(DEFAULT_SETTINGS.goalKg);
    expect(stored("70")).toBe(0);
  });
});
