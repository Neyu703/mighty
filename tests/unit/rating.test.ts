import { describe, expect, it } from "vitest";
import { knownTags, rated, ratingOf, toggledTag } from "../../src/core/rating";
import { searchWorkouts } from "../../src/core/search";
import { doneSetCount } from "../../src/core/stats";
import type { Workout } from "../../src/core/types";

const workout: Workout = { id: "a", name: "Push", startedAt: 0, endedAt: 1, notes: "", exercises: [] };

describe("session rating", () => {
  it("is empty until given and removed when emptied", () => {
    expect(ratingOf(workout)).toEqual({ effort: null, energy: null, tags: [] });
    const some = rated(workout, { effort: 4 });
    expect(some.rating).toEqual({ effort: 4, energy: null, tags: [] });
    expect(rated(some, { energy: 2 }).rating?.energy).toBe(2);
    expect(rated(some, { effort: null })).not.toHaveProperty("rating");
    expect(rated(workout, { energy: 1 }).rating?.energy).toBe(1);
    expect(rated(workout, { tags: ["Ill"] }).rating?.tags).toEqual(["Ill"]);
  });

  it("switches tags regardless of case", () => {
    expect(toggledTag(["Ill"], " ill ")).toEqual([]);
    expect(toggledTag(["Ill"], "Stress")).toEqual(["Ill", "Stress"]);
    expect(toggledTag(["Ill"], "  ")).toEqual(["Ill"]);
  });

  it("offers suggested and used tags once and finds them", () => {
    const tagged = rated(workout, { tags: ["ill", "Travel"] });
    expect(knownTags(["Ill"], [tagged, workout])).toEqual(["ill", "Travel"]);
    expect(searchWorkouts([tagged], "travel", () => "")).toHaveLength(1);
  });
});

describe("running totals", () => {
  it("counts ticked sets without warm-ups", () => {
    const set = { id: "s", type: "normal", done: true } as Workout["exercises"][number]["sets"][number];
    const sets = [set, { ...set, type: "warmup" as const }, { ...set, done: false }];
    const entry = { id: "e", exerciseId: "x", notes: "", supersetId: null, restSeconds: null, sets };
    expect(doneSetCount({ ...workout, exercises: [entry] })).toBe(1);
  });
});
