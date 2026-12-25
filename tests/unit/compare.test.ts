import { describe, expect, it } from "vitest";
import { compareWorkouts, previousWorkout } from "../../src/core/compare";
import type { Measurement } from "../../src/data/measurements";
import type { Workout } from "../../src/core/types";
import { entry, set, workout } from "./data";

const named = (name: string, at: number, exercises: Workout["exercises"]): Workout => ({
  ...workout(`${name}${at}`, at, exercises),
  name,
});

const older = named("Push", 1, []);
const last = named("Push", 2, [
  entry("bench", [set({ weight: 80, reps: 5 })]),
  entry("dip", [set({ weight: 30, reps: 8 })]),
  entry("plank", [set({ seconds: 60 })]),
]);
const current = named("Push", 3, [
  entry("bench", [set({ type: "warmup", weight: 200, reps: 1 }), set({ weight: 82.5, reps: 5 })]),
  entry("dip", [set({ weight: 20, reps: 8 })]),
  entry("plank", [set({ type: "warmup", seconds: 10 })]),
  entry("fly", [set({ weight: 15, reps: 10 })]),
]);
const measurementOf = (id: string): Measurement => (id === "dip" ? "assisted" : "weightReps");

describe("previous workout", () => {
  it("is the latest earlier one of the same name", () => {
    const all = [current, older, named("Pull", 2, []), last];
    expect(previousWorkout(all, current)).toBe(last);
    expect(previousWorkout(all, older)).toBeUndefined();
  });
});

describe("comparison", () => {
  const result = compareWorkouts(current, last, measurementOf);

  it("skips exercises without working sets and marks new ones", () => {
    expect(result.map((item) => item.exerciseId)).toEqual(["bench", "dip", "fly"]);
    expect(result[2]!.changes).toBeNull();
  });

  it("knows which direction is better", () => {
    const bench = result[0]!.changes!;
    expect(bench.find((change) => change.metric === "topWeight")).toEqual({
      metric: "topWeight",
      value: 82.5,
      delta: 2.5,
      better: true,
    });
    expect(bench.find((change) => change.metric === "totalReps")?.better).toBeNull();
    expect(result[1]!.changes!.find((change) => change.metric === "leastAssist")).toMatchObject({
      delta: -10,
      better: true,
    });
  });

  it("only compares numbers both workouts have", () => {
    const bare = named("Push", 2, [entry("bench", [set({ reps: 5 })])]);
    expect(compareWorkouts(current, bare, measurementOf)[0]!.changes!.map((change) => change.metric)).toEqual([
      "totalReps",
    ]);
  });
});
