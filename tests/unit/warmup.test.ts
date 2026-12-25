import { describe, expect, it } from "vitest";
import { loadingFor } from "../../src/core/plates";
import { SETTING_SECTIONS } from "../../src/core/settings";
import { warmupSets } from "../../src/core/warmup";
import { createAppStore } from "../../src/store";
import { editorSlice } from "../../src/store/slices";
import { entry, set, workout } from "./data";

const barbell = loadingFor("barbell", "kg", {}, []);
const ask = (working: number, extra: Partial<Parameters<typeof warmupSets>[0]> = {}) =>
  warmupSets({ working, unit: "kg", step: 2.5, loading: barbell, ...extra }).map((item) => [item.weight, item.reps]);

describe("warmupSets", () => {
  it("ramps up in loadable weights", () => {
    expect(ask(100)).toEqual([
      [40, 8],
      [60, 5],
      [75, 3],
      [90, 1],
    ]);
  });

  it("leaves out steps that repeat or reach the working weight", () => {
    expect(ask(30)).toEqual([
      [20, 8],
      [22.5, 3],
      [25, 1],
    ]);
    expect(ask(20)).toEqual([]);
    expect(ask(0)).toEqual([]);
  });

  it("rounds down to the step without plates and takes own values", () => {
    expect(ask(33, { loading: null, percents: { "1": 50 }, reps: { "1": 10 }, off: ["2", "3", "4"] })).toEqual([
      [15, 10],
    ]);
  });

  it("shows the defaults in the settings", () => {
    const fields = SETTING_SECTIONS.find((section) => section.id === "warmup")!.fields;
    expect(fields["warmupPercents"]!.rows[0]!.read({}, {})).toBe(40);
    expect(fields["warmupReps"]!.rows[0]!.read({}, {})).toBe(8);
  });
});

describe("warmupAdded", () => {
  it("puts the ramp in front and replaces open warm-ups", () => {
    const store = createAppStore();
    const sets = [set({ type: "warmup" }), set({ weight: 100 })];
    store.dispatch(editorSlice.actions.workoutStarted(workout("w", 1, [entry("bench", sets)])));
    const add = (entryId: string) =>
      store.dispatch(editorSlice.actions.warmupAdded({ target: "workout", entryId, ramp: [{ weight: 40, reps: 8 }] }));
    add("entry-bench");
    add("missing");
    const result = store.getState().editor.workout!.exercises[0]!.sets;
    expect(result.map((item) => [item.type, item.weight])).toEqual([
      ["warmup", 40],
      ["normal", 100],
    ]);
  });
});
