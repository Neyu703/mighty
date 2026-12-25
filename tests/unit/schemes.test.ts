import { describe, expect, it } from "vitest";
import { suggest, type SuggestInput } from "../../src/core/suggest";
import { DEFAULT_SETTINGS, upgradeSettings } from "../../src/core/settings";
import type { Session } from "../../src/core/stats";
import type { SetEntry } from "../../src/core/types";
import type { Scheme } from "../../src/data/progression";
import { withScheme } from "../../src/settings/suggestions";
import { bench, set } from "./data";

const DAY = 86_400_000;
const NOW = 1000 * DAY;
const sets = (weight: number | null, ...reps: number[]) => reps.map((count) => set({ weight, reps: count }));
const session = (list: SetEntry[], daysAgo = 3): Session => ({
  workoutId: "w",
  workoutName: "w",
  startedAt: NOW - daysAgo * DAY,
  sets: list,
});
const ask = (scheme: Scheme, list: SetEntry[], extra: Partial<SuggestInput> = {}) =>
  suggest({ exercise: bench, scheme, history: [session(list)], unit: "kg", now: NOW, range: [8, 12], ...extra });
const assisted = { ...bench, measurement: "assisted" as const };

describe("linear progression", () => {
  it("adds weight once every set reached the range", () => {
    expect(ask("linear", sets(80, 9, 8))).toMatchObject({ weight: 82.5, reps: 8, reason: { kind: "linear", reps: 8 } });
    expect(ask("linear", sets(20, 9), { exercise: assisted })).toMatchObject({ weight: 17.5 });
  });

  it("repeats until the reps are there, and after a maximal set", () => {
    expect(ask("linear", sets(80, 9, 6))).toMatchObject({ weight: 80, reps: 8, reason: { kind: "repeat" } });
    expect(ask("linear", [set({ weight: 80, reps: 9, rpe: 10 })])).toMatchObject({ weight: 80, reps: 9 });
  });

  it("counts reps without weight", () => {
    const exercise = { ...bench, measurement: "reps" as const };
    expect(ask("linear", sets(null, 9), { exercise })).toMatchObject({ reps: 10, reason: { kind: "moreReps" } });
  });
});

describe("effort based progression", () => {
  const at = (rpe: number | null) => [set({ weight: 80, reps: 9, rpe })];

  it("adds weight after an easy session and repeats a maximal one", () => {
    expect(ask("effort", at(7))).toMatchObject({ weight: 82.5, reps: 9, reason: { kind: "easy", repsLeft: 3 } });
    expect(ask("effort", at(10))).toMatchObject({ weight: 80, reps: 9, reason: { kind: "hard" } });
    expect(ask("effort", [set({ weight: 20, reps: 9, rpe: 7 })], { exercise: assisted })).toMatchObject({
      weight: 17.5,
    });
  });

  it("falls back to double progression in between or without effort", () => {
    expect(ask("effort", at(9))).toMatchObject({ reps: 10, reason: { kind: "moreReps" } });
    expect(ask("effort", at(null))).toMatchObject({ reps: 10, reason: { kind: "moreReps" } });
  });
});

describe("schemes", () => {
  it("suggests nothing when off and uses double progression by default", () => {
    expect(ask("off", sets(80, 9))).toBeNull();
    expect(DEFAULT_SETTINGS.scheme).toBe("double");
  });

  it("keeps an own scheme per exercise", () => {
    const own = withScheme({}, "bench", "linear");
    expect(own).toEqual({ bench: "linear" });
    expect(withScheme(own, "bench", null)).toEqual({});
    expect(upgradeSettings({ schemes: { a: "linear", b: "nonsense" as Scheme } }).schemes).toEqual({ a: "linear" });
    expect(upgradeSettings({ schemes: 3 as unknown as Record<string, Scheme> }).schemes).toEqual({});
  });
});
