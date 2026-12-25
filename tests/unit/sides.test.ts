import { describe, expect, it } from "vitest";
import { partnerOf, secondsOfPairs, withPair } from "../../src/core/sides";
import { editorSlice } from "../../src/store/slices";
import { entry, set, workout } from "./data";

const left = (changes = {}) => set({ side: "left", ...changes });
const right = (changes = {}) => set({ side: "right", ...changes });

describe("pairs", () => {
  it("are a left and a right set next to each other", () => {
    const sets = [left(), right(), right(), left(), left(), set(), right({ type: "drop" })];
    expect(secondsOfPairs(sets)).toEqual([false, true, false, true, false, false, false]);
    expect(partnerOf(sets, 0)).toBe(sets[1]);
    expect(partnerOf(sets, 1)).toBe(sets[0]);
    expect(partnerOf(sets, 4)).toBeNull();
  });
});

describe("withPair", () => {
  it("turns the untouched first set into a pair", () => {
    const first = set();
    const sets = withPair([first]);
    expect(sets.map((item) => item.side)).toEqual(["left", "right"]);
    expect(sets[0]!.id).toBe(first.id);
  });

  it("repeats each side with its own values", () => {
    const sets = withPair([left({ weight: 10, rpe: 8, done: true }), right({ weight: 12 })]);
    expect(sets.slice(2)).toMatchObject([
      { side: "left", weight: 10, rpe: null, done: false },
      { side: "right", weight: 12 },
    ]);
  });

  it("starts from nothing, from a set without side and after a warm-up", () => {
    expect(withPair([]).map((item) => item.side)).toEqual(["left", "right"]);
    expect(withPair([set({ weight: 20, type: "warmup" })]).slice(1)).toMatchObject([
      { side: "left", weight: 20, type: "normal" },
      { side: "right", weight: 20, type: "normal" },
    ]);
  });
});

describe("setAdded", () => {
  it("adds a pair on one-sided exercises and a single set otherwise", () => {
    const running = workout("w", 0, [entry("row", [set()])]);
    let state = editorSlice.reducer(undefined, editorSlice.actions.workoutStarted(running));
    const ref = { target: "workout" as const, entryId: "entry-row" };
    state = editorSlice.reducer(state, editorSlice.actions.setAdded({ ...ref, paired: true }));
    expect(state.workout!.exercises[0]!.sets).toHaveLength(2);
    state = editorSlice.reducer(state, editorSlice.actions.setAdded(ref));
    expect(state.workout!.exercises[0]!.sets).toHaveLength(3);
  });
});
