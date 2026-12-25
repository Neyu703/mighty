import { describe, expect, it } from "vitest";
import { repRange, suggest } from "../../src/core/progression";
import type { Exercise } from "../../src/core/types";
import { createAppStore } from "../../src/store";
import { editorSlice } from "../../src/store/slices";
import { bench, entry, set, workout } from "./data";

const as = (changes: Partial<Exercise>): Exercise => ({ ...bench, ...changes });
const sets = (weight: number | null, ...reps: number[]) => reps.map((count) => set({ weight, reps: count }));

describe("suggest", () => {
  it("adds a rep until the top of the range", () => {
    expect(suggest(bench, sets(80, 10, 9, 9), "kg")).toMatchObject({ weight: 80, reps: 10, reason: { top: 12 } });
  });

  it("adds the loadable step once every top set reached the top", () => {
    const last = [set({ type: "warmup", weight: 100, reps: 1 }), ...sets(80, 12, 12), ...sets(60, 8)];
    expect(suggest(bench, last, "kg")).toEqual({
      weight: 82.5,
      reps: 8,
      reason: { kind: "moreWeight", sets: 2, reps: 12 },
    });
  });

  it("holds the weight after a maximal session", () => {
    expect(suggest(bench, [set({ weight: 80, reps: 12, rpe: 10 })], "kg")).toMatchObject({ weight: 80, reps: 12 });
  });

  it("steps in pounds", () => {
    const result = suggest(bench, sets(45.359237, 12), "lb");
    expect(result!.weight! / 0.45359237).toBeCloseTo(105);
  });

  it("lowers the assistance and counts reps without weight", () => {
    expect(suggest(as({ measurement: "assisted" }), sets(20, 12), "kg")).toMatchObject({
      weight: 17.5,
      reason: { kind: "lessAssistance" },
    });
    expect(suggest(as({ measurement: "reps" }), sets(null, 15), "kg")).toMatchObject({ weight: null, reps: 16 });
    expect(suggest(as({ measurement: "weightedBodyweight" }), sets(null, 6), "kg")).toMatchObject({
      weight: 0,
      reps: 7,
    });
  });

  it("stays quiet without a basis", () => {
    expect(suggest(bench, undefined, "kg")).toBeNull();
    expect(suggest(bench, [set({ weight: 80 })], "kg")).toBeNull();
    expect(suggest(as({ measurement: "duration" }), sets(1, 1), "kg")).toBeNull();
  });

  it("repeats after a break and judges the range by the best set", () => {
    expect(suggest(bench, sets(80, 10, 7, 5), "kg", 40)).toMatchObject({ weight: 80, reps: 5, reason: { days: 40 } });
    expect(suggest(bench, sets(80, 10, 7, 5), "kg", 3)).toMatchObject({ reps: 6, reason: { top: 12 } });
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

describe("editor mechanics", () => {
  const editor = editorSlice.actions;
  const start = () => {
    const store = createAppStore();
    const sets = [set({ weight: 50 }), set(), set({ weight: 70 }), set({ weight: 50, done: true })];
    store.dispatch(editor.workoutStarted(workout("w", 1, [entry("bench", sets)])));
    return store;
  };
  const ref = { target: "workout" as const, entryId: "entry-bench" };
  const weights = (store: ReturnType<typeof start>) =>
    store.getState().editor.workout!.exercises[0]!.sets.map((item) => item.weight);

  it("carries a new weight on to open sets that did not have their own", () => {
    const store = start();
    const setId = store.getState().editor.workout!.exercises[0]!.sets[0]!.id;
    store.dispatch(editor.setChanged({ ...ref, setId, changes: { weight: 55 } }));
    expect(weights(store)).toEqual([55, 55, 70, 50]);
  });

  it("replaces and restores an exercise", () => {
    const store = start();
    const original = store.getState().editor.workout!.exercises[0]!;
    store.dispatch(editor.entryReplaced({ ...ref, exerciseId: "other" }));
    expect(weights(store)).toEqual([null, null, null, null]);
    store.dispatch(editor.entryRestored({ target: "workout", entry: original, index: 0 }));
    expect(weights(store)).toEqual([50, null, 70, 50]);
    store.dispatch(editor.entryRemoved(ref));
    store.dispatch(editor.entryRestored({ target: "workout", entry: original, index: 0 }));
    expect(store.getState().editor.workout!.exercises).toHaveLength(1);
    store.dispatch(editor.entryReplaced({ ...ref, entryId: "missing", exerciseId: "x" }));
    store.dispatch(editor.entryRestored({ target: "template", entry: original, index: 0 }));
    expect(store.getState().editor.template).toBeNull();
  });
});
