import { describe, expect, it } from "vitest";
import { finishEdited } from "../../src/core/workout";
import { createAppStore } from "../../src/store";
import { selectWorkoutsFor } from "../../src/store/selectors";
import { editorSlice, historySlice } from "../../src/store/slices";
import { entry, set, workout } from "./data";

const done = set({ id: "a", done: true, weight: 60, reps: 5 });
const past = workout("w", 2, [entry("bench", [done, set({ id: "b" })])]);

describe("editing a finished workout", () => {
  it("keeps its times and drops what is not ticked", () => {
    const saved = finishEdited(past)!;
    expect([saved.startedAt, saved.endedAt]).toEqual([2, past.endedAt]);
    expect(saved.exercises[0]!.sets).toEqual([done]);
    expect(finishEdited(workout("w", 2, [entry("bench", [set()])]))).toBeNull();
  });

  it("works on a copy and leaves the running workout alone", () => {
    const store = createAppStore();
    store.dispatch(historySlice.actions.saved([workout("before", 1, []), past, workout("after", 3, [])]));
    store.dispatch(editorSlice.actions.workoutStarted(workout("running", 4, [])));
    store.dispatch(editorSlice.actions.pastOpened(past));
    store.dispatch(editorSlice.actions.detailsChanged({ target: "past", name: "Legs" }));
    expect(store.getState().editor.past!.name).toBe("Legs");
    expect(store.getState().history.w!.name).toBe("w");
    expect(store.getState().editor.workout!.name).toBe("running");
    expect(selectWorkoutsFor(store.getState(), "past").map((item) => item.id)).toEqual(["before"]);
    expect(selectWorkoutsFor(store.getState(), "workout")).toHaveLength(3);
    store.dispatch(editorSlice.actions.pastClosed());
    expect(store.getState().editor.past).toBeNull();
  });
});
