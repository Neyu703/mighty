import { describe, expect, it } from "vitest";
import { loadingFor } from "../../src/core/plates";
import { upgradeSettings } from "../../src/core/settings";
import type { Session } from "../../src/core/stats";
import { estimatedMax, percentWeight, withMax, withPercentages, type TrainingMaxes } from "../../src/core/trainingMax";
import { createWorkout } from "../../src/core/workout";
import type { Template } from "../../src/core/types";
import { set } from "./data";

const session = (...list: ReturnType<typeof set>[]): Session => ({
  workoutId: "w",
  workoutName: "w",
  startedAt: 0,
  sets: list,
});

describe("training max", () => {
  it("estimates the max from working sets only", () => {
    const history = [session(set({ weight: 100, reps: 1 }), set({ type: "warmup", weight: 200, reps: 5 }))];
    expect(estimatedMax(history)).toBeCloseTo(100);
    expect(estimatedMax([session(set({ weight: null, reps: null }))])).toBeNull();
    expect(estimatedMax([])).toBeNull();
  });

  it("rounds a share down to what can be loaded", () => {
    const base = { max: 101, percent: 75, unit: "kg" as const, step: 2 };
    expect(percentWeight({ ...base, loading: null })).toBe(74);
    expect(percentWeight({ ...base, loading: loadingFor("barbell", "kg", {}, []) })).toBe(75);
  });

  it("fills in percentage sets of exercises with a max", () => {
    const entry = (exerciseId: string) => ({
      id: exerciseId,
      exerciseId,
      notes: "",
      supersetId: null,
      restSeconds: null,
      sets: [set({ percent: 80 }), set({ weight: 60 })],
    });
    const template: Template = { id: "t", name: "t", notes: "", exercises: [entry("a"), entry("b"), entry("c")] };
    const filled = withPercentages(createWorkout("w", 0, template), { a: 100, c: 100 }, (id, max, percent) =>
      id === "c" ? null : (max * percent) / 100,
    );
    expect(filled.exercises.map((item) => item.sets.map((one) => one.weight))).toEqual([
      [80, 60],
      [null, 60],
      [null, 60],
    ]);
    expect(filled.exercises[0]!.sets[0]!.percent).toBe(80);
  });

  it("keeps only usable stored values", () => {
    expect(withMax({ a: 100 }, "b", 50)).toEqual({ a: 100, b: 50 });
    expect(withMax({ a: 100 }, "a", null)).toEqual({});
    expect(upgradeSettings({ trainingMaxes: { a: 100, b: -1 } }).trainingMaxes).toEqual({ a: 100 });
    expect(upgradeSettings({ trainingMaxes: 3 as unknown as TrainingMaxes }).trainingMaxes).toEqual({});
  });
});
