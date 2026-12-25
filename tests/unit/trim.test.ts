import { describe, expect, it } from "vitest";
import { estimatedSeconds, trimToTime } from "../../src/core/trim";
import type { WorkoutExercise } from "../../src/core/types";
import { createSet } from "../../src/core/workout";
import { TRIM } from "../../src/data/trim";

const rest = () => 75;
/** An entry of 2 minutes per set. */
const entry = (id: string, sets: number, supersetId: string | null = null, warmups = 0): WorkoutExercise => ({
  id,
  exerciseId: id,
  notes: "",
  supersetId,
  restSeconds: null,
  sets: Array.from({ length: sets + warmups }, (_, index) =>
    createSet({ type: index < warmups ? "warmup" : "normal" }),
  ),
});

describe("trimming to the time there is", () => {
  it("estimates sets and rests, resting once per superset round", () => {
    expect(estimatedSeconds([entry("a", 2)], rest)).toBe(2 * (TRIM.workSeconds + 75));
    expect(estimatedSeconds([entry("a", 1, "s"), entry("b", 1, "s")], rest)).toBe(2 * TRIM.workSeconds + 75);
    expect(estimatedSeconds([{ ...entry("a", 0), sets: [createSet({ seconds: 10 })] }], rest)).toBe(85);
  });

  const workout = [entry("squat", 4, null, 1), entry("bench", 4), entry("row", 3), entry("curl", 3)];

  it("leaves a workout alone that fits", () => {
    expect(trimToTime(workout, 60, rest)).toEqual({ exercises: workout, cuts: [], seconds: 15 * 120 });
  });

  it("pairs accessories before it takes anything away", () => {
    const result = trimToTime(workout, 27, rest);
    expect(result.cuts).toEqual([{ kind: "superset", entryIds: ["row", "curl"] }]);
    expect(result.exercises.map((item) => item.sets.length)).toEqual([5, 4, 3, 3]);
    expect(workout[2]!.supersetId).toBeNull();
  });

  it("then cuts accessory sets, then accessories, then main sets, and keeps warm-ups", () => {
    const result = trimToTime(workout, 1, rest);
    expect(result.exercises.map((item) => [item.id, item.sets.length, item.supersetId])).toEqual([
      ["squat", 3, null],
      ["bench", 2, null],
    ]);
    expect(result.cuts).toEqual([
      { kind: "drop", entryId: "curl" },
      { kind: "drop", entryId: "row" },
      { kind: "sets", entryId: "bench", count: 2 },
      { kind: "sets", entryId: "squat", count: 2 },
    ]);
    expect(result.seconds).toBeGreaterThan(60);
  });

  it("adds up the sets taken from one exercise", () => {
    const result = trimToTime([entry("a", 2), entry("b", 2), entry("c", 5)], 13, rest);
    expect(result.cuts).toEqual([{ kind: "sets", entryId: "c", count: 3 }]);
  });
});
