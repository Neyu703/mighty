import { describe, expect, it } from "vitest";
import { backOffWeights, type BackOffInput } from "../../src/core/backOff";
import { exchangeOf } from "../../src/core/formats/exchange";
import { lossesOf } from "../../src/core/formats";
import { FORMATS } from "../../src/core/formats/index";
import { topSets } from "../../src/core/suggest/context";
import { readTemplate, writeTemplate } from "../../src/core/templateShare";
import { toKg } from "../../src/core/units";
import { toTemplate } from "../../src/core/workout";
import { createAppStore } from "../../src/store";
import { editorSlice } from "../../src/store/slices";
import { bench, entry, set, workout } from "./data";

const editor = editorSlice.actions;
const input: Omit<BackOffInput, "sets"> = { assisted: false, unit: "kg", step: 2.5, loading: null };
const backOff = (changes = {}) => set({ id: "b", type: "backoff", share: 85, reps: 8, ...changes });
const moved = (sets: BackOffInput["sets"], changes: Partial<BackOffInput> = {}) =>
  backOffWeights({ ...input, sets, ...changes }).get("b");

describe("back-off sets", () => {
  it("take their share of the hardest normal set, rounded down to the step", () => {
    const sets = [
      set({ type: "warmup", weight: 120 }),
      set({ weight: 90 }),
      set({ type: "failure", weight: 100 }),
      set({ type: "drop", weight: 130 }),
    ];
    expect(moved([...sets, backOff()])).toBe(85);
    expect(moved([...sets, backOff({ share: 72 })])).toBe(70);
    expect(moved([set({ weight: toKg(200, "lb") }), backOff()], { unit: "lb", step: 5 })).toBe(toKg(170, "lb"));
  });

  it("only get what can be loaded", () => {
    const loading = { bar: 20, plates: [20, 10, 5] };
    expect(moved([set({ weight: 100 }), backOff()], { loading })).toBe(80);
    expect(moved([set({ weight: 20 }), backOff()], { loading })).toBe(20);
  });

  it("get more help on assisted machines, measured by the smallest counterweight", () => {
    const sets = [set({ weight: 40 }), set({ weight: 34 }), backOff()];
    expect(moved(sets, { assisted: true, step: 5 })).toBe(40);
    expect(moved(sets, { assisted: true, loading: { weights: [30, 38, 46] } })).toBe(46);
  });

  it("stay as they are without a top set, once ticked, with a weight of their own, or when they already fit", () => {
    expect(moved([set(), backOff()])).toBeUndefined();
    for (const changes of [{ done: true }, { share: null }, { type: "normal" }, { weight: 85 }]) {
      expect(moved([set({ weight: 100 }), backOff(changes)])).toBeUndefined();
    }
  });

  it("stop following once a weight is typed in", () => {
    const store = createAppStore();
    const own = () => store.getState().editor.workout!.exercises[0]!.sets[1]!;
    const ref = { target: "workout" as const, entryId: "entry-bench", setId: "b" };
    store.dispatch(editor.workoutStarted(workout("w", 1, [entry("bench", [set({ weight: 100 }), backOff()])])));
    store.dispatch(editor.backOffMoved({ ...ref, weight: 85 }));
    store.dispatch(editor.backOffMoved({ ...ref, setId: "gone", weight: 1 }));
    store.dispatch(editor.setChanged({ ...ref, changes: { weight: 85, reps: 10 } }));
    expect(own()).toMatchObject({ weight: 85, reps: 10, share: 85 });
    store.dispatch(editor.setChanged({ ...ref, changes: { weight: 80 } }));
    expect(own()).toMatchObject({ weight: 80, share: null });
    store.dispatch(editor.setChanged({ ...ref, changes: { share: 90 } }));
    expect(own().share).toBe(90);
  });

  it("keep their share in new workouts, templates and shared templates", () => {
    const sets = [set({ weight: 100 }), backOff({ weight: 85 })];
    const store = createAppStore();
    store.dispatch(editor.workoutStarted(workout("w", 1, [])));
    store.dispatch(editor.exercisesAdded({ target: "workout", exerciseIds: ["bench"], previous: [sets] }));
    expect(store.getState().editor.workout!.exercises[0]!.sets[1]).toMatchObject({ type: "backoff", share: 85 });
    const template = toTemplate(workout("t", 1, [entry("bench", sets)]));
    expect(template.exercises[0]!.sets[1]).toMatchObject({ share: 85, weight: 85 });
    const shared = readTemplate(writeTemplate(template, []), [bench]);
    expect(shared!.template.exercises[0]!.sets.map(({ type, share }) => [type, share])).toEqual([
      ["normal", undefined],
      ["backoff", 85],
    ]);
  });

  it("do not steer the suggestion", () => {
    const sets = [set({ weight: 100, reps: 5 }), backOff({ weight: 105, reps: 12 })];
    const session = { workoutId: "w", workoutName: "", startedAt: 1, sets };
    expect(topSets(bench, session)).toMatchObject({ load: 100, sets: [sets[0]] });
  });

  it("travel as normal sets to apps that do not know them, which is said before", () => {
    const history = [workout("w", 1, [entry("bench", [backOff({ weight: 85, done: true })])])];
    const file = exchangeOf(history, () => "Bench", "kg");
    expect(lossesOf(file, FORMATS.hevy)).toContain("setTypes");
    expect(FORMATS.hevy.write(file)).not.toContain("backoff");
  });
});
