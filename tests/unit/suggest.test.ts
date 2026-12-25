import { describe, expect, it } from "vitest";
import { alternativesTo } from "../../src/core/alternatives";
import { repRange, suggest, valuesFor, type Suggestion } from "../../src/core/suggest";
import type { Session } from "../../src/core/stats";
import type { Exercise, SetEntry, WeightUnit } from "../../src/core/types";
import { bench, set } from "./data";

const DAY = 86_400_000;
const NOW = 1000 * DAY;
const as = (changes: Partial<Exercise>): Exercise => ({ ...bench, ...changes });
const sets = (weight: number | null, ...reps: number[]) => reps.map((count) => set({ weight, reps: count }));
const session = (list: SetEntry[], daysAgo = 3): Session => ({
  workoutId: "w",
  workoutName: "w",
  startedAt: NOW - daysAgo * DAY,
  sets: list,
});
const ask = (history: Session[], exercise = bench, unit: WeightUnit = "kg") =>
  suggest({ exercise, history, unit, now: NOW });
const last = (list: SetEntry[], exercise = bench) => ask([session(list)], exercise);

describe("suggest", () => {
  it("adds a rep until the top of the range", () => {
    expect(last(sets(80, 10, 9, 9))).toMatchObject({ weight: 80, reps: 10, reason: { top: 12 } });
  });

  it("adds the loadable step once every top set reached the top", () => {
    const list = [set({ type: "warmup", weight: 100, reps: 1 }), ...sets(80, 12, 12), ...sets(60, 8)];
    expect(last(list)).toEqual({
      weight: 82.5,
      reps: 8,
      seconds: null,
      reason: { kind: "moreWeight", sets: 2, reps: 12 },
    });
  });

  it("ignores drop sets", () => {
    expect(last([...sets(80, 9), set({ type: "drop", weight: 90, reps: 3 })])).toMatchObject({ weight: 80 });
  });

  it("holds the weight after a maximal session", () => {
    expect(last([set({ weight: 80, reps: 12, rpe: 10 })])).toMatchObject({ weight: 80, reps: 12 });
  });

  it("steps in pounds", () => {
    const result = ask([session(sets(45.359237, 12))], bench, "lb");
    expect(result!.weight! / 0.45359237).toBeCloseTo(105);
  });

  it("lowers the assistance and counts reps without weight", () => {
    expect(last(sets(20, 12), as({ measurement: "assisted" }))).toMatchObject({
      weight: 17.5,
      reason: { kind: "lessAssistance" },
    });
    expect(last(sets(null, 15), as({ measurement: "reps" }))).toMatchObject({ weight: null, reps: 16 });
    expect(last(sets(null, 6), as({ measurement: "weightedBodyweight" }))).toMatchObject({ weight: 0, reps: 7 });
  });

  it("adds time to timed sets", () => {
    const held = [set({ seconds: 45 }), set({ seconds: 30 })];
    expect(last(held, as({ measurement: "duration" }))).toEqual({
      weight: null,
      reps: null,
      seconds: 35,
      reason: { kind: "moreTime", seconds: 35 },
    });
    const carried = [set({ weight: 24, seconds: 40 })];
    expect(last(carried, as({ measurement: "weightDuration" }))).toMatchObject({ weight: 24, seconds: 45 });
  });

  it("stays quiet without a basis", () => {
    expect(ask([])).toBeNull();
    expect(last([set({ weight: 80 })])).toBeNull();
    expect(last([set({ distance: 1000, seconds: 300 })], as({ measurement: "distanceDuration" }))).toBeNull();
    expect(suggest({ exercise: bench, history: [session(sets(80, 9))], unit: "kg", now: NOW }, [])).toBeNull();
  });

  it("repeats after a break", () => {
    expect(ask([session(sets(80, 10, 7), 30)])).toMatchObject({ weight: 80, reps: 7, reason: { days: 30 } });
    expect(ask([session([set({ seconds: 60 })], 90)], as({ measurement: "duration" }))).toMatchObject({
      seconds: 60,
      reason: { kind: "afterBreak" },
    });
  });

  it("starts lighter after a really long break", () => {
    expect(ask([session(sets(100, 8), 90)])).toMatchObject({ weight: 90, reps: 8, reason: { kind: "comeback" } });
    expect(ask([session(sets(5, 8), 90)])).toMatchObject({ weight: 2.5 });
    expect(ask([session(sets(18, 8), 90)], as({ measurement: "assisted" }))).toMatchObject({ weight: 20.5 });
    expect(ask([session(sets(40, 8), 90)], as({ measurement: "assisted" }))).toMatchObject({ weight: 45 });
  });

  it("suggests a lighter round on a plateau", () => {
    const stuck = [session(sets(80, 9, 8), 3), session(sets(80, 9, 8), 6), session(sets(80, 9, 9), 9)];
    expect(ask(stuck)).toMatchObject({ weight: 70, reps: 8, reason: { kind: "plateau", sessions: 3 } });
  });

  it("sees no plateau while something still moves", () => {
    const kinds = (history: Session[]) => ask(history)!.reason.kind;
    const flat = session(sets(80, 9), 6);
    expect(kinds([session(sets(80, 10)), flat, session(sets(80, 9), 9)])).toBe("moreReps");
    expect(kinds([flat, flat, session(sets(77.5, 12), 9)])).toBe("moreReps");
    expect(kinds([flat, flat, session([set({ weight: 80 })], 9)])).toBe("moreReps");
    expect(kinds([flat, flat])).toBe("moreReps");
    expect(kinds([session(sets(80, 12)), session(sets(80, 12), 6), session(sets(80, 12), 9)])).toBe("moreWeight");
  });

  it("uses own steps and range, the exercise's own range first", () => {
    const own = (exercise: Exercise) =>
      suggest({
        exercise,
        history: [session(sets(80, 6))],
        unit: "kg",
        now: NOW,
        range: [4, 6],
        steps: { barbell: 1.25 },
      });
    expect(own(bench)).toMatchObject({ weight: 81.25, reps: 4 });
    expect(own(as({ repRange: [8, 10] }))).toMatchObject({ weight: 80, reps: 7 });
  });

  it("picks a range", () => {
    expect([repRange(bench, 5), repRange(bench, 8), repRange(bench, 12), repRange(bench, 30)]).toEqual([
      [5, 8],
      [8, 12],
      [8, 12],
      [12, 20],
    ]);
    expect(repRange(as({ repRange: [3, 5] }), 20)).toEqual([3, 5]);
  });
});

describe("valuesFor", () => {
  const more: Suggestion = { weight: 80, reps: 9, seconds: null, reason: { kind: "moreReps", reps: 9, top: 12 } };

  it("keeps better sets of last time at the same weight", () => {
    expect(valuesFor(more, set({ weight: 80, reps: 11 }))).toEqual({ weight: 80, reps: 11 });
    expect(valuesFor(more, set({ weight: 60, reps: 11 }))).toEqual({ weight: 80, reps: 9 });
    expect(valuesFor(more, set({ weight: 80 }))).toEqual({ weight: 80, reps: 9 });
    expect(valuesFor(more, null)).toEqual({ weight: 80, reps: 9 });
  });

  it("writes only what the suggestion holds", () => {
    const time: Suggestion = { weight: null, reps: null, seconds: 35, reason: { kind: "moreTime", seconds: 35 } };
    expect(valuesFor(time, set({ seconds: 50 }))).toEqual({ seconds: 50 });
    expect(valuesFor(time, set())).toEqual({ seconds: 35 });
  });

  it("does not carry old reps into a lighter round", () => {
    const lighter: Suggestion = { ...more, reason: { kind: "plateau", sessions: 3 } };
    expect(valuesFor(lighter, set({ weight: 80, reps: 11 }))).toEqual({ weight: 80, reps: 9 });
  });
});

describe("alternativesTo", () => {
  const dumbbell = as({ id: "db", name: "Dumbbell Press", equipment: "dumbbell" });
  const fly = as({ id: "fly", name: "Fly", secondary: [] });
  const dips = as({ id: "dips", name: "Dips", measurement: "reps", secondary: [] });
  const pushUp = as({ id: "push", name: "Push Up", measurement: "reps", secondary: [] });
  const curl = as({ id: "curl", name: "Curl", primary: ["biceps"] });

  it("ranks by likeness, then recency, then name", () => {
    const all = [bench, curl, pushUp, dips, fly, dumbbell];
    const names = (recent: string[]) => alternativesTo(bench, all, recent).map((item) => item.id);
    expect(names([])).toEqual(["db", "fly", "dips", "push"]);
    expect(names(["push"])).toEqual(["db", "fly", "push", "dips"]);
  });
});
