import { describe, expect, it } from "vitest";
import { pausedMs, pausedSince, trainedMs } from "../../src/core/pauses";
import { secondsOf } from "../../src/core/insights";
import { finishWorkout, forgottenEnd } from "../../src/core/workout";
import { minutesOf, withTime } from "../../src/core/workoutTime";
import { createAppStore } from "../../src/store";
import { selectPaused } from "../../src/store/selectors";
import { editorSlice } from "../../src/store/slices";
import { entry, set, workout } from "./data";

const MINUTE = 60_000;
const editor = editorSlice.actions;
const done = [entry("bench", [set({ done: true, doneAt: 10 * MINUTE })])];
const running = { ...workout("w", 0, done), endedAt: null };

describe("a paused workout", () => {
  it("leaves its pauses out of the duration", () => {
    const paused = {
      ...running,
      pauses: [
        { from: 20 * MINUTE, to: 30 * MINUTE },
        { from: 40 * MINUTE, to: null },
      ],
    };
    expect(trainedMs(running, 50 * MINUTE)).toBe(50 * MINUTE);
    expect(trainedMs(paused, 25 * MINUTE)).toBe(20 * MINUTE);
    expect(trainedMs(paused, 90 * MINUTE)).toBe(30 * MINUTE);
    expect(pausedMs(paused, 25 * MINUTE, 35 * MINUTE)).toBe(5 * MINUTE);
    expect([pausedSince(null), pausedSince(running), pausedSince(paused)]).toEqual([null, null, 40 * MINUTE]);
    expect(secondsOf(finishWorkout(paused, 40 * MINUTE)!)).toBe(30 * 60);
    // Ended afterwards at an earlier set, only what was paused before that counts
    expect(secondsOf(finishWorkout(paused, 10 * MINUTE)!)).toBe(10 * 60);
  });

  it("has the duration that is typed in afterwards", () => {
    const finished = { ...workout("w", 0, done), endedAt: 60 * MINUTE, pauses: [{ from: 0, to: 20 * MINUTE }] };
    expect(minutesOf(finished)).toBe(40);
    expect(minutesOf(withTime(finished, 0, 45))).toBe(45);
  });

  it("is not a forgotten one", () => {
    const paused = { ...running, pauses: [{ from: 15 * MINUTE, to: null }] };
    const resumed = { ...running, pauses: [{ from: 15 * MINUTE, to: 60 * MINUTE }] };
    expect(forgottenEnd(paused, 500 * MINUTE, 20)).toBeNull();
    expect(forgottenEnd(resumed, 61 * MINUTE, 20)).toBeNull();
    expect(forgottenEnd(resumed, 75 * MINUTE, 20)).toBe(10 * MINUTE);
  });

  it("holds rest and stopwatch and lets them go on where they stood", () => {
    const store = createAppStore();
    const state = () => store.getState().editor;
    store.dispatch(editor.workoutPaused(1));
    expect(state().workout).toBeNull();
    store.dispatch(editor.workoutStarted(running));
    store.dispatch(editor.workoutResumed(5));
    expect(state().workout).toEqual(running);
    store.dispatch(editor.workoutPaused(1000));
    store.dispatch(editor.workoutPaused(2000));
    expect(state().workout!.pauses).toEqual([{ from: 1000, to: null }]);
    expect(selectPaused(store.getState())).toBe(true);
    store.dispatch(editor.workoutResumed(4000));
    expect(selectPaused(store.getState())).toBe(false);
    store.dispatch(editor.restStarted({ seconds: 60, now: 5000 }));
    store.dispatch(editor.stopwatchChanged({ entryId: "e", setId: "s", startedAt: 5000, goal: null }));
    store.dispatch(editor.workoutPaused(10_000));
    store.dispatch(editor.workoutResumed(110_000));
    expect(state().rest!.endsAt).toBe(165_000);
    expect(state().stopwatch!.startedAt).toBe(105_000);
    expect(state().workout!.pauses).toEqual([
      { from: 1000, to: 4000 },
      { from: 10_000, to: 110_000 },
    ]);
  });
});
