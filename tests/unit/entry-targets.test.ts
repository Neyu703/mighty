import { describe, expect, it } from "vitest";
import { rangeText, repTarget } from "../../src/core/targets";
import { suggest } from "../../src/core/suggest";
import { readTemplate, writeTemplate } from "../../src/core/templateShare";
import { copyExercises, toTemplate } from "../../src/core/workout";
import { bench, entry, set, workout } from "./data";

const DAY = 86_400_000;

describe("targets of a template", () => {
  it("reads a range, also from a single end", () => {
    expect(repTarget({})).toBeNull();
    expect(repTarget({ minReps: 8, maxReps: 12 })).toEqual([8, 12]);
    expect(repTarget({ minReps: 12, maxReps: 8 })).toEqual([8, 12]);
    expect(repTarget({ maxReps: 5 })).toEqual([5, 5]);
    expect(repTarget({ minReps: 6, maxReps: null })).toEqual([6, 6]);
    expect([rangeText([8, 12]), rangeText([5, 5])]).toEqual(["8–12", "5"]);
  });

  it("decides the suggestion", () => {
    const history = [
      { workoutId: "w", workoutName: "w", startedAt: 0, sets: [set({ weight: 80, reps: 6, rpe: 8.5 })] },
    ];
    const ask = (targetRange?: [number, number], targetRpe?: number) =>
      suggest({ exercise: bench, history, unit: "kg", now: 3 * DAY, targetRange, targetRpe });
    expect(ask()).toMatchObject({ weight: 80, reps: 7 });
    expect(ask([4, 6])).toMatchObject({ weight: 82.5, reps: 4 });
    expect(ask([4, 6], 8)).toMatchObject({ weight: 80, reps: 6 });
  });

  it("stays with copies and shared files, and only there when set", () => {
    const planned = { ...entry("bench", [set()]), minReps: 8, maxReps: 12, targetRpe: 8 };
    expect(copyExercises([planned])[0]).toMatchObject({ minReps: 8, maxReps: 12, targetRpe: 8 });
    const template = toTemplate(workout("Push", 1, [planned, entry("bench", [set()])]));
    const [first, second] = readTemplate(writeTemplate(template, []), [bench])!.template.exercises;
    expect(first).toMatchObject({ minReps: 8, maxReps: 12, targetRpe: 8 });
    expect(Object.keys(second!)).not.toContain("minReps");

    const hostile = { ...template, exercises: [{ ...planned, minReps: -1, maxReps: 2.5, targetRpe: 99 }] };
    expect(Object.keys(readTemplate(writeTemplate(hostile, []), [bench])!.template.exercises[0]!)).not.toContain(
      "targetRpe",
    );
  });
});
