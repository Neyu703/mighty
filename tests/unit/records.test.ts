import { describe, expect, it } from "vitest";
import { recordRows, summaryOf } from "../../src/core/records";
import { sessionsOf } from "../../src/core/stats";
import type { Measurement } from "../../src/data/measurements";
import { entry, set, workout } from "./data";

const measurementOf = (id: string): Measurement =>
  id === "pullup" ? "assisted" : id === "plank" ? "duration" : "weightReps";

const first = workout("first", 1000, [
  entry("bench", [set({ weight: 80, reps: 5, done: true })]),
  entry("pullup", [set({ weight: 20, reps: 5, done: true })]),
]);
const second = workout("second", 2000, [
  entry("bench", [set({ weight: 85, reps: 5, done: true })]),
  entry("pullup", [set({ weight: 15, reps: 5, done: true })]),
  entry("plank", [set({ seconds: 60, done: true })]),
]);
const later = workout("later", 3000, [entry("bench", [set({ weight: 200, reps: 5, done: true })])]);

describe("record rows", () => {
  it("lists set, session and rep records", () => {
    const rows = recordRows(sessionsOf([first, second], "bench"), "weightReps");
    expect(rows.map((row) => row.kind)).toContain("bestSession");
    expect(rows.find((row) => row.kind === "reps")).toMatchObject({ reps: 5, value: 85, startedAt: 2000 });
    expect(recordRows([], "weightReps")).toEqual([]);
    const falling = sessionsOf([workout("a", 1, second.exercises), workout("b", 2, first.exercises)], "bench");
    expect(recordRows(falling, "weightReps").find((row) => row.kind === "bestSession")?.startedAt).toBe(1);
    expect(recordRows(sessionsOf([second], "plank"), "duration").map((row) => row.kind)).toEqual(["longestTime"]);
  });
});

describe("summary", () => {
  const [bench, pullup, plank] = summaryOf(second, [later, second, first], measurementOf);

  it("announces records against what came before only", () => {
    expect(bench!.records.map((row) => row.kind)).toEqual([
      "maxWeight",
      "best1RM",
      "bestSetVolume",
      "bestSession",
      "reps",
    ]);
    expect(bench!.change).toMatchObject({ better: true });
    expect(bench!.change!.difference).toBeGreaterThan(0);
  });

  it("treats less assistance as better", () => {
    expect(pullup!.change).toEqual({ unit: "weight", value: 15, difference: -5, better: true });
  });

  it("handles the first time and figures that cannot be compared", () => {
    expect(plank).toEqual({ exerciseId: "plank", firstTime: true, records: [], change: null });
    const empty = workout("empty", 4000, [entry("bench", [set({ done: true })])]);
    expect(summaryOf(empty, [first], measurementOf)[0]!.change).toBeNull();
  });
});
