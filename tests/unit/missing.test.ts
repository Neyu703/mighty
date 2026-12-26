import { describe, expect, it } from "vitest";
import type { BodyNumbers } from "../../src/core/health/composition";
import { bodyNeeds, energyNeeds, planNeeds } from "../../src/core/health/missing";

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

describe("missing values", () => {
  it("asks for nothing when everything is there", () => {
    expect(bodyNeeds(man)).toEqual([]);
    expect(energyNeeds(man)).toEqual([]);
    expect(planNeeds(man, "moderate", "mifflin")).toEqual([]);
  });

  it("lists every value of an empty profile", () => {
    expect(bodyNeeds(nothing)).toEqual(["weight", "waist", "hips", "neck"]);
    expect(energyNeeds(nothing)).toEqual(["heightCm", "birthYear", "weight"]);
    expect(planNeeds(nothing, "moderate", "mifflin")).toEqual(["heightCm", "birthYear", "weight"]);
  });

  it("leaves the neck out where height and age already give a body fat", () => {
    expect(bodyNeeds({ ...man, neckCm: 0 })).toEqual([]);
    expect(bodyNeeds({ ...man, neckCm: 0, weightKg: 0 })).toEqual(["weight"]);
    expect(bodyNeeds({ ...man, neckCm: 0, age: 0 })).toEqual(["neck"]);
    expect(bodyNeeds({ ...man, neckCm: 0, age: 0, bodyFat: 15 })).toEqual([]);
  });

  it("plans without the year of birth when the measured lean mass is enough", () => {
    expect(planNeeds({ ...man, age: 0 }, "moderate", "katch")).toEqual([]);
    expect(planNeeds({ ...nothing, bodyFat: 15 }, "moderate", "katch")).toEqual(["heightCm", "weight"]);
    expect(planNeeds({ ...man, age: 0, neckCm: 0 }, "moderate", "katch")).toEqual(["birthYear"]);
  });
});
