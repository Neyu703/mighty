import { describe, expect, it } from "vitest";
import { monthOf, monthReportOf } from "../../src/core/monthReport";
import { exercisesWithRecords, recordCounts, summaryOf } from "../../src/core/records";
import { bestSetOf } from "../../src/core/stats";
import { yearReviewOf } from "../../src/core/yearReview";
import type { Measurement } from "../../src/data/measurements";
import { createAppStore } from "../../src/store";
import { selectRecordCounts } from "../../src/store/selectors";
import { historySlice } from "../../src/store/slices";
import { entry, set, workout } from "./data";

describe("best set of a workout", () => {
  it.each<[Measurement, Parameters<typeof set>[0][], number]>([
    [
      "weightReps",
      [
        { weight: 60, reps: 10 },
        { weight: 65, reps: 8 },
        { weight: 65, reps: 6 },
      ],
      1,
    ],
    ["weightedBodyweight", [{ reps: 8 }, { reps: 12 }], 1],
    [
      "assisted",
      [
        { weight: 30, reps: 8 },
        { weight: 20, reps: 5 },
        { weight: 20, reps: 7 },
      ],
      2,
    ],
    ["reps", [{ reps: 15 }, { reps: 12 }], 0],
    ["duration", [{ seconds: 30 }, { seconds: 60 }], 1],
    [
      "weightDuration",
      [
        { weight: 20, seconds: 30 },
        { weight: 20, seconds: 40 },
      ],
      1,
    ],
    [
      "distanceDuration",
      [
        { distance: 1000, seconds: 300 },
        { distance: 1000, seconds: 280 },
      ],
      1,
    ],
    ["distanceDuration", [{ seconds: 300 }, { seconds: 400 }], 1],
    ["distanceDuration", [{ distance: 1000 }, { distance: 2000 }], 1],
  ])("is found for %s", (measurement, changes, best) => {
    const sets = changes.map((change) => set(change));
    expect(bestSetOf(sets, measurement)).toBe(sets[best]);
  });

  it.each<Measurement>([
    "weightReps",
    "weightedBodyweight",
    "assisted",
    "reps",
    "duration",
    "weightDuration",
    "distanceDuration",
  ])("keeps the first of two empty sets for %s", (measurement) => {
    const sets = [set(), set()];
    expect(bestSetOf(sets, measurement)).toBe(sets[0]);
  });

  it("leaves warm-ups and partial reps out", () => {
    const working = set({ weight: 50, reps: 5 });
    expect(bestSetOf([set({ type: "warmup", weight: 90, reps: 1 }), working], "weightReps")).toBe(working);
    expect(bestSetOf([set({ type: "partial", weight: 90, reps: 1 })], "weightReps")).toBeNull();
    expect(bestSetOf([], "reps")).toBeNull();
  });
});

describe("records per workout", () => {
  const measurementOf = (id: string): Measurement =>
    id === "pullup" ? "assisted" : id === "plank" ? "duration" : "weightReps";
  const lifted = (weight: number, reps: number) => set({ weight, reps, done: true });
  const history = [
    workout("a", 1000, [entry("bench", [lifted(80, 5)]), entry("pullup", [set({ weight: 20, reps: 5 })])]),
    workout("b", 2000, [entry("bench", [lifted(85, 5)]), entry("plank", [set({ seconds: 60 })])]),
    workout("c", 3000, [entry("bench", [lifted(80, 5)]), entry("pullup", [set({ weight: 15, reps: 8 })])]),
    workout("d", 4000, [entry("bench", [lifted(85, 6), lifted(90, 3)]), entry("plank", [set({ seconds: 90 })])]),
    workout("e", 5000, [entry("bench", []), entry("plank", [set({ type: "warmup", seconds: 200 })])]),
  ];

  it("agrees with the summary of each workout", () => {
    const counts = recordCounts([...history].reverse(), measurementOf);
    for (const item of history) {
      const summary = summaryOf(item, history, measurementOf).filter((part) =>
        item.exercises.some((own) => own.exerciseId === part.exerciseId && own.sets.length > 0),
      );
      expect([item.id, counts.get(item.id)]).toEqual([item.id, exercisesWithRecords(summary)]);
    }
    expect(counts.get("a")).toBe(0);
    expect(counts.get("d")).toBeGreaterThan(0);
  });

  it("is kept in the store for the cards", () => {
    const store = createAppStore();
    store.dispatch(historySlice.actions.saved(history));
    // Unknown exercises count as reps, so only the sixth rep of "d" is a record
    expect(selectRecordCounts(store.getState()).get("d")).toBeGreaterThan(0);
  });
});

describe("record counts", () => {
  const at = (day: number) => new Date(2026, 2, day, 12).getTime();
  const lift = (id: string, day: number, weight: number) =>
    workout(id, at(day), [entry("bench", [set({ weight, reps: 5, done: true })])]);
  const history = [lift("a", 2, 100), lift("b", 9, 110)];
  const measurementOf = (): Measurement => "weightReps";

  it("counts an exercise once, however many records one set breaks, the same everywhere", () => {
    const [bench] = summaryOf(history[1]!, history, measurementOf);
    expect(bench!.records.length).toBeGreaterThan(1);
    expect(exercisesWithRecords(summaryOf(history[1]!, history, measurementOf))).toBe(1);
    expect(recordCounts(history, measurementOf).get("b")).toBe(1);
    expect(monthReportOf(history, monthOf(at(2)), measurementOf, () => undefined).records).toBe(1);
    expect(yearReviewOf(history, measurementOf, 2026).records).toBe(1);
  });
});
