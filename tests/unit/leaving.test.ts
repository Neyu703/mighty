import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createAppStore } from "../../src/store";
import { LEAVE_MS, removeEntryLeaving, removeSetLeaving, stay } from "../../src/store/leaving";
import { editorSlice } from "../../src/store/slices";
import { entry, set, workout } from "./data";

const curl = entry("curl", [set({ weight: 10 }), set({ weight: 12 }), set({ weight: 14 })]);
const [first, second, third] = curl.sets;
const row = entry("row", [set({ weight: 40 })]);
const press = entry("press", [set({ weight: 60 })]);
const ref = { target: "workout", entryId: curl.id } as const;

const open = () => {
  const store = createAppStore();
  store.dispatch(editorSlice.actions.workoutStarted(workout("w", 1, [curl, row, press])));
  return store;
};
type Store = ReturnType<typeof open>;
const exercises = (store: Store) => store.getState().editor.workout!.exercises.map((item) => item.id);
const sets = (store: Store) => store.getState().editor.workout!.exercises[0]!.sets.map((item) => item.id);

/** What the undo button of the toast does. */
const undo = (store: Store) => {
  const toast = store.getState().ui.toast;
  if (toast?.kind === "setRemoved") {
    store.dispatch(stay(toast.set.id));
    store.dispatch(editorSlice.actions.setRestored(toast));
  } else if (toast?.kind === "entryChanged") {
    store.dispatch(stay(toast.entry.id));
    store.dispatch(editorSlice.actions.entryRestored(toast));
  }
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("removing a set", () => {
  it("takes it out once it has collapsed, with no component left to do it", () => {
    const store = open();
    store.dispatch(removeSetLeaving(ref, second!.id));
    expect(store.getState().ui.leaving).toEqual([second!.id]);
    expect(sets(store)).toHaveLength(3);
    vi.advanceTimersByTime(LEAVE_MS);
    expect(sets(store)).toEqual([first!.id, third!.id]);
    expect(store.getState().ui.leaving).toEqual([]);
  });

  it("keeps it when undo comes while it is still leaving", () => {
    const store = open();
    store.dispatch(removeSetLeaving(ref, second!.id));
    undo(store);
    vi.runAllTimers();
    expect(sets(store)).toEqual([first!.id, second!.id, third!.id]);
    expect(store.getState().ui.leaving).toEqual([]);
  });

  it("brings it back when undo comes afterwards", () => {
    const store = open();
    store.dispatch(removeSetLeaving(ref, second!.id));
    vi.runAllTimers();
    undo(store);
    expect(sets(store)).toEqual([first!.id, second!.id, third!.id]);
  });

  it("puts the second of two quick removals back into its place", () => {
    for (const wait of [0, LEAVE_MS]) {
      const store = open();
      store.dispatch(removeSetLeaving(ref, first!.id));
      store.dispatch(removeSetLeaving(ref, third!.id));
      vi.advanceTimersByTime(wait);
      undo(store);
      vi.runAllTimers();
      expect(sets(store)).toEqual([second!.id, third!.id]);
    }
  });

  it("ignores a second request and a set that is not there", () => {
    const store = open();
    store.dispatch(removeSetLeaving(ref, first!.id));
    store.dispatch(removeSetLeaving(ref, first!.id));
    store.dispatch(removeSetLeaving(ref, "none"));
    store.dispatch(removeSetLeaving({ target: "workout", entryId: "none" }, second!.id));
    store.dispatch(removeSetLeaving({ target: "template", entryId: curl.id }, second!.id));
    expect(store.getState().ui.leaving).toEqual([first!.id]);
    vi.runAllTimers();
    expect(sets(store)).toEqual([second!.id, third!.id]);
  });
});

describe("removing an exercise", () => {
  it("keeps it when undo comes while it is still leaving", () => {
    const store = open();
    store.dispatch(removeEntryLeaving(ref));
    undo(store);
    vi.runAllTimers();
    expect(exercises(store)).toEqual([curl.id, row.id, press.id]);
  });

  it("takes it out and brings it back", () => {
    const store = open();
    store.dispatch(removeEntryLeaving(ref));
    vi.advanceTimersByTime(LEAVE_MS);
    expect(exercises(store)).toEqual([row.id, press.id]);
    undo(store);
    expect(exercises(store)).toEqual([curl.id, row.id, press.id]);
  });

  it("puts the second of two quick removals back into its place", () => {
    const store = open();
    store.dispatch(removeEntryLeaving(ref));
    store.dispatch(removeEntryLeaving({ target: "workout", entryId: press.id }));
    vi.runAllTimers();
    undo(store);
    expect(exercises(store)).toEqual([row.id, press.id]);
  });

  it("ignores an exercise that is not there", () => {
    const store = open();
    store.dispatch(removeEntryLeaving({ target: "workout", entryId: "none" }));
    store.dispatch(removeEntryLeaving({ target: "template", entryId: curl.id }));
    store.dispatch(stay("none"));
    expect(store.getState().ui.toast).toBeNull();
  });
});
