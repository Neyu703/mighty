import { describe, expect, it } from "vitest";
import { bodyNumbersOf } from "../../src/core/body";
import { bodyReport, type BodyNumbers } from "../../src/core/health/composition";

const man: BodyNumbers = {
  sex: "male",
  age: 30,
  heightCm: 180,
  weightKg: 80,
  neckCm: 38,
  waistCm: 86,
  hipsCm: 98,
  bodyFat: 0,
};
const nothing: BodyNumbers = { ...man, age: 0, heightCm: 0, weightKg: 0, neckCm: 0, waistCm: 0, hipsCm: 0 };

describe("body report", () => {
  it("matches the published formulas", () => {
    const report = bodyReport(man);
    expect(report.bmi).toEqual({ value: expect.closeTo(24.691, 3), category: "normal" });
    expect(report.healthyKg).toEqual([expect.closeTo(59.94, 2), expect.closeTo(81, 2)]);
    expect(report.bodyFat).toMatchObject({ source: "navy", category: "fitness", idealPercent: 12.7 });
    expect(report.bodyFat!.percent).toBeCloseTo(16.87, 2);
    expect(report.idealKg!.devine).toBeCloseTo(74.99, 2);
    expect(report.ffmi!.value).toBeCloseTo(report.bodyFat!.leanKg / 3.24);
    expect(report.ffmi!.normalised).toBeCloseTo(report.ffmi!.value);
    expect(report.waistToHeight).toBeCloseTo(0.478, 3);
    expect(report.waistToHip).toBeCloseTo(0.878, 3);
    expect(report.surface).toBeCloseTo(2);
  });

  it("prefers a measured value and falls back to the BMI estimate", () => {
    expect(bodyReport({ ...man, bodyFat: 11 }).bodyFat).toMatchObject({ percent: 11, source: "measured" });
    const estimate = bodyReport({ ...man, neckCm: 0 }).bodyFat!;
    expect(estimate.source).toBe("bmi");
    expect(estimate.percent).toBeCloseTo(20.33, 1);
  });

  it("uses the hips for women", () => {
    const woman: BodyNumbers = { ...man, sex: "female", heightCm: 166, weightKg: 64, neckCm: 32, waistCm: 72 };
    expect(bodyReport(woman).bodyFat!.source).toBe("navy");
    expect(bodyReport({ ...woman, hipsCm: 0 }).bodyFat!.source).toBe("bmi");
  });

  it("interpolates the ideal body fat and stops at the ends of the table", () => {
    const ideal = (age: number) => bodyReport({ ...man, age }).bodyFat!.idealPercent;
    expect(ideal(33)).toBeCloseTo(13.3);
    expect(ideal(16)).toBe(8.5);
    expect(ideal(70)).toBe(20.9);
    expect(ideal(0)).toBeNull();
  });

  it("gives no number for missing input", () => {
    expect(bodyReport(nothing)).toEqual({
      bmi: null,
      healthyKg: null,
      bodyFat: null,
      idealKg: null,
      ffmi: null,
      waistToHeight: null,
      waistToHip: null,
      surface: null,
    });
    expect(bodyReport({ ...man, heightCm: 0, bodyFat: 20 }).ffmi).toBeNull();
    expect(bodyReport({ ...man, age: 0, neckCm: 0 }).bodyFat).toBeNull();
  });
});

describe("numbers for the calculators", () => {
  it("takes the latest entry of each measurement", () => {
    const now = new Date(2026, 5, 1).getTime();
    const entries = [
      { id: "1", kind: "weight" as const, time: 1, value: 90 },
      { id: "2", kind: "weight" as const, time: 2, value: 80 },
      { id: "3", kind: "neck" as const, time: 1, value: 38 },
    ];
    expect(bodyNumbersOf(entries, { sex: "male", birthYear: 1996, heightCm: 180 }, now)).toEqual({
      ...man,
      waistCm: 0,
      hipsCm: 0,
    });
    expect(bodyNumbersOf([], { sex: "male", birthYear: 0, heightCm: 0 }, now)).toEqual(nothing);
  });
});
