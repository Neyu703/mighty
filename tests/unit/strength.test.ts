import { describe, expect, it } from "vitest";
import type { Session } from "../../src/core/stats";
import { bestEstimate, curveAt, standingOf } from "../../src/core/strength";
import { CATALOGUE } from "../../src/data/catalogue";
import { COMPETITION_LIFTS, STRENGTH, type StrengthTable } from "../../src/data/strength";
import { set } from "./data";

const group = (bodyKg: number, squat: number[]) => ({ bodyKg, lifters: 1, squat, bench: squat, deadlift: squat });
const groups = [group(60, [50, 100, 150]), group(80, [70, 140, 210])];
const table: StrengthTable = {
  source: "test",
  date: "2026-01-01",
  percentiles: [1, 50, 99],
  groups: { male: groups, female: groups },
};
const person = { sex: "male" as const, bodyKg: 60 };

describe("bestEstimate", () => {
  const session = (...sets: ReturnType<typeof set>[]): Session => ({
    workoutId: "w",
    workoutName: "w",
    startedAt: 1,
    sets,
  });

  it("takes the best set that allows an estimate", () => {
    const sets = [
      set({ weight: 100, reps: 1 }),
      set({ weight: 90, reps: 6 }),
      set({ weight: 200, reps: 1, type: "warmup" }),
      set({ weight: 100, reps: 11 }),
      set({ weight: null, reps: null }),
    ];
    expect(bestEstimate([session(...sets)])).toBe(108);
  });

  it("is zero without sets", () => {
    expect(bestEstimate([])).toBe(0);
  });
});

describe("curveAt", () => {
  it("uses the outer groups beyond the table and interpolates between", () => {
    expect(curveAt(groups, "squat", 40)).toEqual([50, 100, 150]);
    expect(curveAt(groups, "squat", 70)).toEqual([60, 120, 180]);
    expect(curveAt(groups, "squat", 120)).toEqual([70, 140, 210]);
  });
});

describe("standingOf", () => {
  it.each([
    [40, 0, false],
    [50, 1, false],
    [75, 25, false],
    [100, 50, false],
    [150, 99, true],
    [500, 99, true],
  ])("places %i kg at %i %%", (max, percent, top) => {
    expect(standingOf(table, person, "squat", max)).toEqual({ percent, top });
  });
});

describe("shipped table", () => {
  it("only names built-in exercises", () => {
    const ids = new Set(CATALOGUE.map((exercise) => exercise.id));
    expect(Object.keys(COMPETITION_LIFTS).filter((id) => !ids.has(id))).toEqual([]);
  });

  it("has rising curves for groups ordered by body weight", () => {
    for (const rows of Object.values(STRENGTH.groups)) {
      expect(rows.map((row) => row.bodyKg)).toEqual(rows.map((row) => row.bodyKg).sort((a, b) => a - b));
      for (const row of rows) {
        for (const curve of [row.squat, row.bench, row.deadlift]) {
          expect(curve).toHaveLength(STRENGTH.percentiles.length);
          expect(curve).toEqual([...curve].sort((a, b) => a - b));
        }
      }
    }
  });
});
