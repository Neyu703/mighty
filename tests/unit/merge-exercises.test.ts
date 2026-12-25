import { describe, expect, it } from "vitest";
import { canMerge, mergeExercises, usesExercise } from "../../src/core/mergeExercises";
import { toTemplate } from "../../src/core/workout";
import { bench, entry, set, workout } from "./data";

const workouts = [workout("a", 1, [entry("old", [set()]), entry("row", [])]), workout("b", 2, [entry("row", [])])];
const data = {
  favouriteExercises: [] as string[],
  workouts,
  templates: [toTemplate(workouts[0]!, "t"), toTemplate(workouts[1]!, "u")],
};

describe("merging exercises", () => {
  it("needs two exercises that record the same values", () => {
    expect(canMerge(bench, { ...bench, id: "other" })).toBe(true);
    expect(canMerge(bench, bench)).toBe(false);
    expect(canMerge(bench, { ...bench, id: "plank", measurement: "duration" })).toBe(false);
  });

  it("moves workouts, templates and the pinned note, keeping the old ones for undo", () => {
    const { before, after } = mergeExercises({ ...data, pinnedNotes: { old: "Seat 4" } }, "old", "bench");
    expect(after.workouts.map((item) => item.exercises.map((e) => e.exerciseId))).toEqual([["bench", "row"]]);
    expect(after.templates.map((item) => item.id)).toEqual(["t"]);
    expect(after.pinnedNotes).toEqual({ bench: "Seat 4" });
    expect(before.workouts).toEqual([workouts[0]]);
    expect(before.pinnedNotes).toEqual({ old: "Seat 4" });
    expect(usesExercise(after.workouts[0]!, "old")).toBe(false);
  });

  it("passes a favourite on", () => {
    const merged = mergeExercises({ ...data, pinnedNotes: {}, favouriteExercises: ["old", "bench"] }, "old", "bench");
    expect(merged.after.favouriteExercises).toEqual(["bench"]);
  });

  it("keeps the note of the target", () => {
    const merged = mergeExercises({ ...data, pinnedNotes: { old: "a", bench: "b" } }, "old", "bench");
    expect(merged.after.pinnedNotes).toEqual({ bench: "b" });
    expect(mergeExercises({ ...data, pinnedNotes: {} }, "old", "bench").after.pinnedNotes).toEqual({});
  });
});
