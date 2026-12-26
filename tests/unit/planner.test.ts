import { describe, expect, it } from "vitest";
import { planWeight, weeklyKg, type PlanInput } from "../../src/core/health/planner";
import { DEFAULT_SETTINGS, SETTING_SECTIONS, upgradeSettings, type Settings } from "../../src/core/settings";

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

describe("weekly pace of the plan", () => {
  const row = SETTING_SECTIONS.find((section) => section.id === "profile")!.fields.kgPerWeek!.rows[0]!;
  const control = row.control as Extract<typeof row.control, { kind: "choice" }>;

  it("reads what is stored as kilograms", () => {
    expect(control.options.map((option) => weeklyKg(option.value, "kg"))).toEqual([0.25, 0.5, 0.75, 1]);
  });

  it("offers round pounds for the same stored values and plans with exactly those", () => {
    const pounds = control.pounds!;
    expect(pounds.options.map((option) => option.value)).toEqual(control.options.map((option) => option.value));
    for (const language of ["en", "de"] as const) {
      expect(pounds.label[language]).toContain("(lb)");
      expect(pounds.label[language]).not.toContain("kg");
    }
    expect(pounds.options.map((option) => option.label.en)).toEqual(["0.5", "1", "1.5", "2"]);
    for (const option of pounds.options) {
      expect(weeklyKg(option.value, "lb")).toBeCloseTo(Number(option.label.en) * 0.45359237, 10);
    }
    // 10 lb at 1 lb a week take 10 weeks
    expect(planWeight({ ...input, goalKg: 80 - 10 * 0.45359237, kgPerWeek: weeklyKg("0.5", "lb") })!.weeks).toBe(10);
  });

  it("keeps what old settings and backups have stored", () => {
    expect(upgradeSettings({ kgPerWeek: "0.75", unit: "lb" } as Partial<Settings>).kgPerWeek).toBe("0.75");
  });
});
