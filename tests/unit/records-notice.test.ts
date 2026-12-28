import { describe, expect, it } from "vitest";
import { repsToRecord, runningRecords } from "../../src/core/runningRecords";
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

describe("a record within reach", () => {
  const running = (...sets: ReturnType<typeof lift>[]) => workout("now", 2, [entry("bench", sets)]);
  const reach = (next: ReturnType<typeof lift>, now = running()) =>
    repsToRecord(next, now, before, "bench", "weightReps");
  const open = { done: false };

  it("says how many reps are missing at this weight", () => {
    expect(reach(lift("b", 100, 5, open))).toBe(1);
    expect(reach(lift("b", 95, 3, open))).toBe(3);
    expect(reach(lift("b", 101, 3, open))).toBe(0);
  });

  it("says nothing when it is too far, not counted or not known", () => {
    expect(reach(lift("b", 60, 2, open))).toBeNull();
    expect(reach(lift("b", 101, 3, { ...open, type: "warmup" }))).toBeNull();
    expect(reach(set({ id: "b", weight: 100, reps: null }))).toBeNull();
    expect(repsToRecord(lift("b", 100, 5, open), running(), [], "bench", "weightReps")).toBeNull();
  });

  it("has to beat what was already trained today", () => {
    expect(reach(lift("c", 100, 5, open), running(lift("b", 100, 6)))).toBe(2);
  });
});
