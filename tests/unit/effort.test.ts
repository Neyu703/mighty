import { describe, expect, it } from "vitest";
import { seriesOf } from "../../src/core/insights";
import { sessionsOf } from "../../src/core/stats";
import { createSet } from "../../src/core/workout";
import type { Workout } from "../../src/core/types";

const workout = (sets: Parameters<typeof createSet>[0][]): Workout => ({
  id: "w",
  name: "Push",
  startedAt: 1,
  endedAt: 2,
  notes: "",
  exercises: [
    {
      id: "e",
      exerciseId: "bench",
      notes: "",
      supersetId: null,
      restSeconds: null,
      sets: sets.map((set) => createSet(set)),
    },
  ],
});

const sessionsFor = (sets: Parameters<typeof createSet>[0][]) => sessionsOf([workout(sets)], "bench");

describe("effort charts", () => {
  const sessions = sessionsFor([
    { weight: 100, reps: 5, rpe: 8, done: true },
    { weight: 100, reps: 5, rpe: 9, done: true },
    { weight: 100, reps: 5, rpe: null, done: true },
  ]);

  it("counts the reps in reserve towards the estimate", () => {
    expect(seriesOf(sessions, "effort1RM")[0]!.value).toBeCloseTo(100 * (1 + 7 / 30));
  });

  it("averages the logged RPE only", () => {
    expect(seriesOf(sessions, "averageRpe")[0]!.value).toBe(8.5);
  });

  it("skips sets without a usable RPE or weight", () => {
    expect(seriesOf(sessionsFor([{ weight: 100, reps: 3, rpe: 4, done: true }]), "effort1RM")).toEqual([]);
    expect(seriesOf(sessionsFor([{ reps: 3, rpe: 8, done: true }]), "effort1RM")).toEqual([]);
    expect(seriesOf(sessionsFor([{ reps: 3, done: true }]), "effort1RM")).toEqual([]);
    expect(seriesOf(sessionsFor([{ weight: 100, reps: 3, done: true }]), "averageRpe")).toEqual([]);
  });
});
