import { describe, expect, it } from "vitest";
import { adviceFor, trainedMuscles, volumeHint } from "../../src/core/suggest/volume";
import type { Workout, WorkoutExercise } from "../../src/core/types";
import { createSet } from "../../src/core/workout";
import type { Feedback } from "../../src/data/feedback";
import { CATALOGUE } from "../../src/data/catalogue";

const exerciseOf = (id: string) => CATALOGUE.find((exercise) => exercise.id === id);
const entry = (exerciseId: string, sets: number): WorkoutExercise => ({
  id: `${exerciseId}-${sets}`,
  exerciseId,
  notes: "",
  supersetId: null,
  restSeconds: null,
  sets: Array.from({ length: sets }, () => createSet()),
});
const BENCH = "bench-press-barbell";
const INCLINE = "incline-bench-press-dumbbell";
const past = (chest: Feedback | undefined, ...exercises: WorkoutExercise[]) =>
  ({ exercises, ...(chest && { feedback: { chest } }) }) as Workout;
const hint = (entries: WorkoutExercise[], workouts: Workout[], index = 0) =>
  volumeHint({ entries, index, exerciseOf, workouts });

describe("volume from recovery feedback", () => {
  it("takes a set away for trouble and adds one only when all was easy", () => {
    expect(adviceFor({ joints: 2, workload: 0 })).toEqual({ change: -1, reason: "joints" });
    expect(adviceFor({ soreness: 2 })).toEqual({ change: -1, reason: "sore" });
    expect(adviceFor({ workload: 2 })).toEqual({ change: -1, reason: "tooMuch" });
    expect(adviceFor({ workload: 0, soreness: 0, joints: 0 })).toEqual({ change: 1, reason: "easy" });
    expect(adviceFor({ workload: 0, joints: 1 })).toBeNull();
    expect(adviceFor({ workload: 0, soreness: 1 })).toBeNull();
    expect(adviceFor({ workload: 1 })).toBeNull();
  });

  it("lists the main muscles once, in order", () => {
    expect(trainedMuscles([entry(BENCH, 1), entry(INCLINE, 1), entry("gone", 1)], exerciseOf)[0]).toBe("chest");
  });

  const easy = past({ workload: 0 }, entry(BENCH, 3), entry(INCLINE, 3));

  it("offers the change until it is made", () => {
    expect(hint([entry(BENCH, 3)], [easy])).toEqual({ muscle: "chest", change: 1, reason: "easy" });
    expect(hint([entry(BENCH, 4)], [easy])).toBeNull();
    const sore = past({ soreness: 2 }, entry(BENCH, 3));
    expect(hint([entry(BENCH, 3)], [sore])).toMatchObject({ change: -1 });
    expect(hint([entry(BENCH, 2)], [sore])).toBeNull();
    expect(hint([entry(BENCH, 1)], [past({ soreness: 2 }, entry(BENCH, 1))])).toBeNull();
  });

  it("offers it once per muscle and only with something to compare with", () => {
    expect(hint([entry(BENCH, 3), entry(INCLINE, 3)], [easy], 1)).toBeNull();
    expect(hint([entry(BENCH, 3)], [])).toBeNull();
    expect(hint([entry(BENCH, 3)], [past(undefined, entry(BENCH, 3))])).toBeNull();
    expect(hint([entry("gone", 3)], [past(undefined, entry("gone", 3))])).toBeNull();
  });
});
