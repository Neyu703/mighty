import { describe, expect, it } from "vitest";
import { mergeExercises, usesExercise } from "../../src/core/mergeExercises";
import { nextSubstitute, substituted } from "../../src/core/substitutes";
import { changedFrom, updatedFrom } from "../../src/core/templates";
import { readTemplate, writeTemplate } from "../../src/core/templateShare";
import type { Exercise, Template, Workout, WorkoutExercise } from "../../src/core/types";
import { createWorkout, toTemplate } from "../../src/core/workout";
import { editorSlice } from "../../src/store/slices";
import { bench, entry, set, workout } from "./data";

const press: Exercise = { ...bench, id: "press", name: "Chest Press (Machine)" };
const single: Exercise = { ...bench, id: "single", name: "Single Arm Press", unilateral: true };
const plank: Exercise = { ...bench, id: "plank", name: "Plank", measurement: "duration", primary: ["abs"] };
const known = new Map([bench, press, single, plank].map((exercise) => [exercise.id, exercise]));
const free = { excludedExercises: [], excludedMuscles: [] };

const slot = (changes: Partial<WorkoutExercise> = {}): WorkoutExercise => ({
  ...entry("bench", [
    set({ type: "warmup", weight: 40, reps: 10 }),
    set({ weight: 80, reps: 8, percent: 80, restSeconds: 150 }),
  ]),
  restSeconds: 120,
  minReps: 6,
  maxReps: 8,
  substitutes: ["press", "single"],
  ...changes,
});

describe("the next substitute", () => {
  it("is the first one that exists and does not hurt", () => {
    expect(nextSubstitute(slot(), known, free)).toBe(press);
    expect(nextSubstitute(slot({ substitutes: ["gone", "single"] }), known, free)).toBe(single);
    expect(nextSubstitute(slot(), known, { ...free, excludedExercises: ["press"] })).toBe(single);
    expect(nextSubstitute(slot(), known, { ...free, excludedMuscles: ["chest"] })).toBeNull();
  });

  it("is not offered without a choice or once a set is done", () => {
    expect(nextSubstitute(entry("bench", [set()]), known, free)).toBeNull();
    expect(nextSubstitute(slot({ sets: [set({ done: true }), set()] }), known, free)).toBeNull();
  });
});

describe("swapping a substitute in", () => {
  it("keeps sets, reps, rest and targets, but no load", () => {
    const next = substituted(slot(), press);
    expect(next).toMatchObject({ exerciseId: "press", restSeconds: 120, minReps: 6, maxReps: 8, standsInFor: "bench" });
    expect(next.sets.map(({ type, weight, reps, restSeconds }) => [type, weight, reps, restSeconds])).toEqual([
      ["warmup", null, 10, undefined],
      ["normal", null, 8, 150],
    ]);
    expect(next.sets[1]!.percent).toBeUndefined();
  });

  it("goes round and ends up at the planned exercise", () => {
    const first = substituted(slot(), press);
    expect(first.substitutes).toEqual(["single", "bench"]);
    const second = substituted(first, single);
    expect([second.substitutes, second.standsInFor]).toEqual([["bench", "press"], "bench"]);
    const back = substituted(second, bench);
    expect([back.exerciseId, back.substitutes]).toEqual(["bench", ["press", "single"]]);
    expect("standsInFor" in back).toBe(false);
    expect(substituted(entry("bench", [set()]), press).substitutes).toEqual(["bench"]);
  });

  it("splits sets into sides and joins them again", () => {
    const sides = substituted(slot(), single);
    expect(sides.sets.map((item) => [item.type, item.side])).toEqual([
      ["warmup", null],
      ["normal", "left"],
      ["normal", "right"],
    ]);
    expect(substituted(sides, bench).sets.map((item) => item.side)).toEqual([null, null]);
    expect(substituted(sides, { ...single, id: "other" }).sets).toHaveLength(3);
  });

  it("carries over only what the other exercise records", () => {
    const held = substituted({ ...slot(), sets: [set({ reps: 8, seconds: 40 })] }, plank);
    expect(held.sets[0]).toMatchObject({ reps: null, seconds: 40 });
  });
});

describe("a workout with a stand-in", () => {
  const template: Template = { id: "t", name: "Push", notes: "", exercises: [slot(), entry("plank", [set()])] };
  const taken = (): Workout => {
    const started = createWorkout("x", 1, template);
    return { ...started, exercises: [substituted(started.exercises[0]!, single), started.exercises[1]!] };
  };

  it("does not count as a change of its template", () => {
    expect(changedFrom(template, taken())).toBe(false);
  });

  it("leaves the planned exercise in the template when something else is taken over", () => {
    const done = taken();
    done.exercises[1]!.sets.push(set());
    expect(changedFrom(template, done)).toBe(true);
    const [first, second] = updatedFrom(template, done).exercises;
    expect(first).toMatchObject({ exerciseId: "bench", substitutes: ["press", "single"] });
    expect(first!.sets[1]).toMatchObject({ weight: 80, percent: 80 });
    expect(second!.sets).toHaveLength(2);
  });

  it("counts as a change when the template does not have the planned exercise any more", () => {
    expect(changedFrom({ ...template, exercises: template.exercises.slice(1) }, taken())).toBe(true);
  });

  it("makes the stand-in the plan of a new template", () => {
    const [first] = toTemplate(taken()).exercises;
    expect(first!.exerciseId).toBe("single");
    expect("standsInFor" in first!).toBe(false);
  });
});

describe("substitutes elsewhere", () => {
  const own: Exercise = { ...press, id: "own", name: "My Press" };
  const template: Template = { id: "t", name: "Push", notes: "", exercises: [slot({ substitutes: ["own", "press"] })] };

  it("travel with a shared template, own exercises included", () => {
    const text = writeTemplate(template, [own]);
    const read = readTemplate(text, [bench, press])!;
    expect(read.exercises.map((exercise) => exercise.id)).toEqual(["own"]);
    expect(read.template.exercises[0]!.substitutes).toEqual(["own", "press"]);
    // The receiver may lack one, or the file may hold nonsense
    expect(readTemplate(text, [bench])!.template.exercises[0]!.substitutes).toEqual(["own"]);
    const odd = JSON.parse(text) as { template: { exercises: { substitutes: unknown }[] } };
    for (const nonsense of ["own", [5, null], undefined]) {
      odd.template.exercises[0]!.substitutes = nonsense;
      expect(readTemplate(JSON.stringify(odd), [bench])!.template.exercises[0]!.substitutes).toBeUndefined();
    }
  });

  it("follow when exercises are merged", () => {
    const history = [workout("w", 1, [substituted(slot({ exerciseId: "own", substitutes: ["press"] }), press)])];
    const data = {
      workouts: history,
      templates: [template],
      pinnedNotes: {},
      favouriteExercises: [],
      excludedExercises: [],
      goals: {},
      exerciseUnits: {},
      cardioFields: {},
    };
    expect(usesExercise(template, "own")).toBe(true);
    const { after } = mergeExercises(data, "own", "bench");
    // Never a substitute for itself
    expect(after.templates[0]!.exercises[0]!.substitutes).toEqual(["press"]);
    expect(after.workouts[0]!.exercises[0]).toMatchObject({ standsInFor: "bench", substitutes: ["bench"] });
    expect(mergeExercises(data, "own", "press").after.templates[0]!.exercises[0]!.substitutes).toEqual(["press"]);
  });

  it("are swapped in the running workout; replacing by hand is a real change", () => {
    const { workoutStarted, entrySubstituted, entryReplaced } = editorSlice.actions;
    const running = workout("w", 1, [slot(), entry("plank", [set()])]);
    const ref = { target: "workout" as const, entryId: "entry-bench" };
    const empty = editorSlice.reducer(undefined, { type: "none" });
    expect(editorSlice.reducer(empty, entrySubstituted({ ...ref, exercise: press }))).toEqual(empty);
    const swapped = editorSlice.reducer(
      editorSlice.reducer(empty, workoutStarted(running)),
      entrySubstituted({ ...ref, exercise: press }),
    );
    expect(swapped.workout!.exercises.map((item) => item.exerciseId)).toEqual(["press", "plank"]);
    const replaced = editorSlice.reducer(swapped, entryReplaced({ ...ref, exerciseId: "single" }));
    expect(replaced.workout!.exercises[0]).toMatchObject({ exerciseId: "single", substitutes: ["bench"] });
    expect(replaced.workout!.exercises[0]!.standsInFor).toBeUndefined();
  });
});
