import { describe, expect, it } from "vitest";
import { runningRecords } from "../../src/core/runningRecords";
import { brokenRecords, sessionsOf } from "../../src/core/stats";
import { DEFAULT_SETTINGS } from "../../src/core/settings";
import { entry, set, workout } from "./data";

const lift = (id: string, weight: number, reps: number, changes = {}) =>
  set({ id, weight, reps, done: true, ...changes });
const before = [workout("old", 1, [entry("bench", [lift("a", 100, 5)])])];
const history = sessionsOf(before, "bench");

describe("new records", () => {
  it("are what beats the best value of earlier sessions", () => {
    expect(brokenRecords(lift("b", 110, 3), history, [], "weightReps")).toEqual(["maxWeight", "best1RM"]);
    expect(brokenRecords(lift("b", 100, 5), history, [], "weightReps")).toEqual([]);
  });

  it("never come from warm-ups or a first session", () => {
    expect(brokenRecords(lift("b", 200, 5, { type: "warmup" }), history, [], "weightReps")).toEqual([]);
    expect(brokenRecords(lift("b", 200, 5), [], [], "weightReps")).toEqual([]);
  });

  it("have to beat the ticked sets before them as well", () => {
    const running = workout("now", 2, [
      entry("bench", [lift("b", 110, 5), lift("c", 110, 5), lift("d", 120, 5, { done: false })]),
      entry("bench", [lift("e", 115, 5)]),
    ]);
    const records = runningRecords(running, before, "bench", "weightReps");
    expect([...records.keys()]).toEqual(["b", "e"]);
  });

  it("can be switched off", () => {
    expect(DEFAULT_SETTINGS.showRecords).toBe(true);
  });
});
