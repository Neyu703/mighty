import { describe, expect, it } from "vitest";
import { createAppStore } from "../../src/store";
import { editorSlice } from "../../src/store/slices";
import { entry, set, workout } from "./data";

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
