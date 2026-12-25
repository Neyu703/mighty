import { describe, expect, it } from "vitest";
import { monthOf, monthReportOf, monthsOf } from "../../src/core/monthReport";
import { bench, entry, set, workout } from "./data";

const day = (month: number, date: number) => new Date(2026, month, date, 12).getTime();
const lift = (id: string, at: number, weight: number) =>
  workout(id, at, [
    entry("bench", [set({ weight, reps: 5, done: true }), set({ weight: 20, reps: 10, type: "warmup", done: true })]),
  ]);
const history = [
  lift("c", day(2, 20), 90),
  lift("b", day(2, 2), 80),
  lift("a", day(1, 10), 70),
  workout("run", day(0, 5), [entry("run", [set({ seconds: 600 })]), entry("walk", [set({ seconds: 60 })])]),
];
const measurementOf = (id: string) => (id === "bench" ? ("weightReps" as const) : ("duration" as const));
const usageOf = (id: string) => (id === "bench" ? bench : undefined);

describe("months", () => {
  it("lists those with workouts, newest first", () => {
    expect(monthsOf(history)).toEqual([monthOf(day(2, 1)), monthOf(day(1, 1)), monthOf(day(0, 1))]);
    expect(monthOf(day(0, 15), 1)).toBe(new Date(2025, 11, 1).getTime());
  });
});

describe("monthReportOf", () => {
  it("sums the month and the one before, without warm-ups", () => {
    const report = monthReportOf(history, monthOf(day(2, 1)), measurementOf, usageOf);
    expect(report).toMatchObject({ workouts: 2, seconds: 120, sets: 2, volume: 850, records: 2 });
    expect(report.before).toEqual({ workouts: 1, seconds: 60, sets: 1, volume: 350 });
    expect(report.exercises).toEqual([{ exerciseId: "bench", workouts: 2 }]);
    expect(report.muscles).toEqual([
      { muscle: "chest", sets: 2 },
      { muscle: "triceps", sets: 1 },
    ]);
  });

  it("opens a month with nothing before it and nothing to count muscles for", () => {
    const report = monthReportOf(history, monthOf(day(0, 1)), measurementOf, usageOf, () => 80);
    expect(report.before).toEqual({ workouts: 0, seconds: 0, sets: 0, volume: 0 });
    expect(report).toMatchObject({ workouts: 1, records: 0, muscles: [] });
  });
});
