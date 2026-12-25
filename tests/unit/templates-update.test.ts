import { describe, expect, it } from "vitest";
import { changedFrom, updatedFrom } from "../../src/core/templates";
import type { Template } from "../../src/core/types";
import { createWorkout, finishWorkout, toggleSuperset } from "../../src/core/workout";
import { entry, set, workout } from "./data";

const template: Template = {
  id: "t",
  name: "Push",
  notes: "slow",
  exercises: toggleSuperset(
    [entry("bench", [set({ weight: 60 }), set({ weight: 60 })]), entry("dip", [set()]), entry("fly", [set()])],
    0,
  ),
};
const started = () => createWorkout("x", 1, template);
const ticked = (from = started()) => ({
  ...from,
  exercises: from.exercises.map((item) => ({ ...item, sets: item.sets.map((each) => ({ ...each, done: true })) })),
});

describe("template after a workout", () => {
  it("remembers where a workout came from", () => {
    expect(started().templateId).toBe("t");
    expect(createWorkout("x", 1).templateId).toBeUndefined();
  });

  it("is left alone when only values differ", () => {
    const heavier = ticked();
    heavier.exercises[0]!.sets[0]!.weight = 80;
    expect(changedFrom(template, finishWorkout(heavier, 2)!)).toBe(false);
  });

  it("notices other sets, types, order, groups and exercises", () => {
    const base = ticked();
    const [first, second, third] = base.exercises;
    for (const exercises of [
      [first!, second!],
      [second!, first!, third!],
      [{ ...first!, sets: first!.sets.slice(1) }, second!, third!],
      [first!, second!, { ...third!, sets: [{ ...third!.sets[0]!, type: "drop" as const }] }],
      [{ ...first!, supersetId: null }, { ...second!, supersetId: null }, third!],
      [first!, second!, { ...third!, exerciseId: "press" }],
    ]) {
      expect(changedFrom(template, { ...base, exercises })).toBe(true);
    }
  });

  it("takes the exercises as done and keeps everything else", () => {
    const done = workout("w", 1, [entry("row", [set({ weight: 50, done: true })])]);
    const next = updatedFrom(template, done);
    expect(next).toMatchObject({ id: "t", name: "Push", notes: "slow" });
    expect(next.exercises.map((item) => item.exerciseId)).toEqual(["row"]);
    expect(next.exercises[0]!.sets[0]).toMatchObject({ weight: 50, done: false });
  });
});
