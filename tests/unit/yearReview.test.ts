import { describe, expect, it } from "vitest";
import { yearReviewOf, yearsOf } from "../../src/core/yearReview";
import type { Measurement } from "../../src/data/measurements";
import { entry, set, workout } from "./data";

const at = (year: number, month: number, day: number) => new Date(year, month, day, 12).getTime();
const lift = (id: string, time: number, weight: number) =>
  workout(id, time, [
    entry("bench", [set({ type: "warmup", weight: 20, reps: 5 }), set({ weight, reps: 5, done: true })]),
  ]);
const data = [
  lift("a", at(2024, 11, 30), 100),
  lift("b", at(2025, 2, 3), 105),
  lift("c", at(2025, 2, 10), 100),
  lift("d", at(2025, 2, 17), 110),
  workout("e", at(2025, 5, 2), [entry("pullup", [set({ reps: 8 })])]),
];
const measurementOf = (id: string): Measurement => (id === "bench" ? "weightReps" : "reps");

describe("year review", () => {
  it("lists the years with workouts", () => {
    expect(yearsOf(data)).toEqual([2025, 2024]);
  });

  it("sums up one year and counts records against the whole history", () => {
    expect(yearReviewOf(data, measurementOf, 2025)).toEqual({
      workouts: 4,
      seconds: 240,
      sets: 4,
      volume: 1575,
      streak: 3,
      top: [
        { exerciseId: "bench", workouts: 3 },
        { exerciseId: "pullup", workouts: 1 },
      ],
      records: 2,
      month: 2,
      weekday: 0,
    });
  });

  it("counts the body into the volume when a weight is known", () => {
    const review = yearReviewOf(
      [lift("a", at(2025, 0, 6), 100)],
      () => "weightedBodyweight",
      2025,
      () => 80,
    );
    expect(review.volume).toBe(900);
  });

  it("has no record in a first session and no month without weight", () => {
    expect(yearReviewOf(data, measurementOf, 2024).records).toBe(0);
    expect(yearReviewOf(data.slice(4), measurementOf, 2025).month).toBeNull();
  });
});
