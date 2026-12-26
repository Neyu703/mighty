import { describe, expect, it } from "vitest";
import { compareWorkouts, headlineOf, previousWorkout } from "../../src/core/compare";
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
      before: 80,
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

  it("puts the first number that moved next to the name", () => {
    expect(headlineOf(result[0]!.changes!)?.metric).toBe("topWeight");
    const moreReps = named("Push", 3, [entry("bench", [set({ weight: 80, reps: 8 })])]);
    expect(headlineOf(compareWorkouts(moreReps, last, measurementOf)[0]!.changes!)?.metric).toBe("best1RM");
    expect(headlineOf(result[1]!.changes!)).toMatchObject({ metric: "leastAssist", better: true });
    expect(headlineOf(compareWorkouts(last, last, measurementOf)[0]!.changes!)).toBeUndefined();
  });

  it("says worse as well as better", () => {
    const lighter = named("Push", 3, [entry("bench", [set({ weight: 75, reps: 5 })])]);
    expect(headlineOf(compareWorkouts(lighter, last, measurementOf)[0]!.changes!)).toMatchObject({
      delta: -5,
      better: false,
    });
  });

  it("ignores rounding noise", () => {
    const noise = named("Push", 3, [entry("bench", [set({ weight: 80.000001, reps: 5 })])]);
    expect(compareWorkouts(noise, last, measurementOf)[0]!.changes!.every((change) => change.delta === 0)).toBe(true);
  });

  it.each<[Measurement, Partial<ReturnType<typeof set>>, Partial<ReturnType<typeof set>>, string, boolean]>([
    ["weightReps", { weight: 50, reps: 5 }, { weight: 55, reps: 5 }, "topWeight", true],
    ["weightedBodyweight", { reps: 5 }, { reps: 7 }, "totalReps", true],
    ["assisted", { weight: 20, reps: 5 }, { weight: 25, reps: 5 }, "leastAssist", false],
    ["reps", { reps: 10 }, { reps: 8 }, "totalReps", false],
    ["duration", { seconds: 30 }, { seconds: 45 }, "longestTime", true],
    ["weightDuration", { weight: 10, seconds: 30 }, { weight: 10, seconds: 40 }, "longestTime", true],
    ["distanceDuration", { distance: 1000, seconds: 300 }, { distance: 1000, seconds: 280 }, "totalTime", false],
  ])("compares what is measured as %s", (measurement, before, now, metric, better) => {
    const earlier = named("Push", 1, [entry("x", [set(before)])]);
    const later = named("Push", 2, [entry("x", [set(now)])]);
    const changes = compareWorkouts(later, earlier, () => measurement)[0]!.changes!;
    expect(headlineOf(changes)).toMatchObject({ metric, better });
  });
});
