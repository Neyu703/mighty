import { describe, expect, it } from "vitest";
import { intervalSets, phaseAt } from "../../src/features/interval/logic";
import { editorSlice } from "../../src/store/slices";
import { entry, set, workout } from "./data";

const plan = { work: 20, rest: 10, rounds: 2 };

describe("phaseAt", () => {
  it("goes through getting ready, work, rest and the end without a last rest", () => {
    expect(phaseAt(plan, 0)).toEqual({ kind: "ready", round: 1, left: 5, completed: 0 });
    expect(phaseAt(plan, 5)).toEqual({ kind: "work", round: 1, left: 20, completed: 0 });
    expect(phaseAt(plan, 27)).toEqual({ kind: "rest", round: 1, left: 8, completed: 1 });
    expect(phaseAt(plan, 35)).toEqual({ kind: "work", round: 2, left: 20, completed: 1 });
    expect(phaseAt(plan, 55)).toEqual({ kind: "done", round: 2, left: 0, completed: 2 });
  });

  it("chains rounds without rest", () => {
    expect(phaseAt({ work: 60, rest: 0, rounds: 3 }, 65)).toEqual({ kind: "work", round: 2, left: 60, completed: 1 });
  });
});

describe("intervalSets", () => {
  it("ticks one set per round with the last values", () => {
    const sets = intervalSets([set({ weight: 20, reps: 10, type: "drop", rpe: 8 })], "weightReps", 20, 2, 1000);
    expect(sets).toHaveLength(2);
    expect(sets[0]).toMatchObject({ weight: 20, reps: 10, type: "normal", rpe: null, done: true, doneAt: 1000 });
    expect(sets[0]!.id).not.toBe(sets[1]!.id);
  });

  it("logs the work time on timed exercises and leaves incomplete sets open", () => {
    expect(intervalSets([], "duration", 30, 1, 5)[0]).toMatchObject({ seconds: 30, done: true });
    expect(intervalSets([], "weightReps", 30, 1, 5)[0]).toMatchObject({ seconds: null, done: false });
  });
});

describe("setsAppended", () => {
  it("adds the rounds to their exercise", () => {
    const running = { ...workout("w", 0, [entry("bench", [set()])]) };
    let state = editorSlice.reducer(undefined, editorSlice.actions.workoutStarted(running));
    const ref = { target: "workout" as const, sets: [set(), set()] };
    state = editorSlice.reducer(state, editorSlice.actions.setsAppended({ ...ref, entryId: "entry-bench" }));
    state = editorSlice.reducer(state, editorSlice.actions.setsAppended({ ...ref, entryId: "gone" }));
    expect(state.workout!.exercises[0]!.sets).toHaveLength(3);
  });
});
