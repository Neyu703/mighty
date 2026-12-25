import { describe, expect, it } from "vitest";
import { deloadWeeks } from "../../src/core/deload";
import { mondayOf } from "../../src/core/insights";
import { suggest } from "../../src/core/suggest";
import { bench, set } from "./data";

// A Monday noon, so weeks can be counted without crossing midnight
const NOW = new Date(2026, 5, 15, 12).getTime();
const weeksAgo = (count: number) => new Date(2026, 5, 15 - 7 * count, 12).getTime();

describe("deloadWeeks", () => {
  it("makes the week after enough training weeks a light one", () => {
    const starts = [6, 5, 4, 3, 2, 1].map(weeksAgo);
    expect([...deloadWeeks(starts, 3, NOW)]).toEqual([mondayOf(NOW, 3)]);
    expect([...deloadWeeks(starts.slice(3), 3, NOW)]).toEqual([mondayOf(NOW, 0)]);
  });

  it("starts counting again after a week off", () => {
    expect(deloadWeeks([5, 4, 2, 1].map(weeksAgo), 3, NOW).size).toBe(0);
  });

  it("plans nothing when off or without history, and ignores later workouts", () => {
    expect(deloadWeeks([weeksAgo(1)], 0, NOW).size).toBe(0);
    expect(deloadWeeks([], 3, NOW).size).toBe(0);
    expect(deloadWeeks([weeksAgo(-2)], 3, NOW).size).toBe(0);
  });
});

describe("planned deload suggestion", () => {
  const ask = (weight: number | null, deload: number, measurement = bench.measurement) =>
    suggest({
      exercise: { ...bench, measurement },
      history: [{ workoutId: "w", workoutName: "w", startedAt: weeksAgo(1), sets: [set({ weight, reps: 8 })] }],
      unit: "kg",
      now: NOW,
      deload,
    });

  it("lowers the weight and says why", () => {
    expect(ask(100, 4)).toMatchObject({ weight: 90, reps: 8, reason: { kind: "deload", weeks: 4 } });
    expect(ask(100, 0)!.reason.kind).toBe("moreReps");
    expect(ask(null, 4, "reps")!.reason.kind).toBe("moreReps");
    expect(ask(null, 4, "weightedBodyweight")!.reason.kind).toBe("moreReps");
  });
});
