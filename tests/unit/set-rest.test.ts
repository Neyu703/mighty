import { describe, expect, it } from "vitest";
import { readTrackerCsv, lossesOf, writeTrackerCsv } from "../../src/core/formats";
import { FORMATS } from "../../src/core/formats/index";
import type { Format } from "../../src/core/formats/types";
import { planImport } from "../../src/core/importing";
import { DEFAULT_SETTINGS } from "../../src/core/settings";
import { changedFrom } from "../../src/core/templates";
import { restOf, toTemplate } from "../../src/core/workout";
import { createAppStore } from "../../src/store";
import { editorSlice } from "../../src/store/slices";
import { bench, entry, set, workout } from "./data";

const editor = editorSlice.actions;

describe("rest of a single set", () => {
  it("fills in only what is not set for the set itself", () => {
    const settings = { ...DEFAULT_SETTINGS, restSeconds: 120, restByType: { warmup: 45 } };
    expect(restOf(settings, null, { type: "normal" })).toBe(120);
    expect(restOf(settings, null, { type: "warmup" })).toBe(45);
    expect(restOf(settings, 90, { type: "warmup" })).toBe(90);
    expect(restOf(settings, 90, { type: "normal", restSeconds: 180 })).toBe(180);
    expect(restOf(settings, 90, { type: "normal", restSeconds: 0 })).toBe(0);
  });

  it("is handed to new and replaced sets and reset for all of them at once", () => {
    const store = createAppStore();
    const get = () => store.getState().editor.workout!.exercises[0]!;
    store.dispatch(editor.workoutStarted(workout("w", 1, [])));
    store.dispatch(
      editor.exercisesAdded({ target: "workout", exerciseIds: ["a"], previous: [[set({ restSeconds: 180 })]] }),
    );
    const ref = { target: "workout" as const, entryId: get().id };
    store.dispatch(editor.setAdded(ref));
    expect(get().sets.map((item) => item.restSeconds)).toEqual([180, 180]);
    store.dispatch(editor.entryReplaced({ ...ref, exerciseId: "b" }));
    expect(get().sets[0]!.restSeconds).toBe(180);
    store.dispatch(editor.restForAll({ ...ref, seconds: 60 }));
    expect(get().restSeconds).toBe(60);
    expect(get().sets.map((item) => item.restSeconds)).toEqual([undefined, undefined]);
    store.dispatch(editor.restForAll({ ...ref, entryId: "gone", seconds: 30 }));
    expect(get().restSeconds).toBe(60);
  });

  it("leaves later weights alone when a value only repeats last time", () => {
    const store = createAppStore();
    store.dispatch(editor.workoutStarted(workout("w", 1, [entry("bench", [set(), set()])])));
    const sets = () => store.getState().editor.workout!.exercises[0]!.sets;
    const ref = { target: "workout" as const, entryId: "entry-bench", setId: sets()[0]!.id };
    store.dispatch(editor.setChanged({ ...ref, changes: { weight: 110 }, keep: true }));
    expect(sets()[1]!.weight).toBeNull();
    store.dispatch(editor.setChanged({ ...ref, changes: { weight: null } }));
    store.dispatch(editor.setChanged({ ...ref, changes: { weight: 115 } }));
    expect(sets()[1]!.weight).toBe(115);
  });

  it("offers the template update when only a pause differs, and keeps pauses in templates", () => {
    const template = toTemplate(workout("t", 1, [entry("bench", [set(), set()])]), "t");
    const done = workout("w", 1, [entry("bench", [set({ restSeconds: 180 }), set()])]);
    expect(changedFrom(template, done)).toBe(true);
    expect(toTemplate(done).exercises[0]!.sets[0]!.restSeconds).toBe(180);
  });

  it("survives a round trip through Strong", () => {
    const sets = [set({ reps: 5, weight: 60 }), set({ reps: 5, weight: 60, restSeconds: 180 })];
    const original = workout("w", new Date(2026, 0, 2, 10).getTime(), [{ ...entry("bench", sets), restSeconds: 120 }]);
    const strong = FORMATS.strong as Format & Required<Pick<Format, "writer">>;
    const file = readTrackerCsv(writeTrackerCsv(strong, [original], () => bench.name, "kg"));
    const imported = planImport(file, "kg", [bench], []).added[0]!.exercises[0]!;
    expect(imported.restSeconds).toBe(120);
    expect(imported.sets.map((item) => item.restSeconds)).toEqual([undefined, 180]);
    const own = workout("o", 1, [entry("bench", [set({ restSeconds: 60 })])]);
    expect(lossesOf([own], FORMATS.hevy)).toContain("restTimes");
  });
});
