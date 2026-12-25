import { describe, expect, it } from "vitest";
import { readTemplate, templateLink, writeTemplate } from "../../src/core/templateShare";
import type { Exercise, Template } from "../../src/core/types";
import { toTemplate } from "../../src/core/workout";
import { bench, entry, set, workout } from "./data";

const own: Exercise = { ...bench, id: "own", name: "Zercher Squat 'Ü'", image: "data:x" };
const template: Template = toTemplate(
  workout("Beine", 1, [
    entry("bench", [set({ type: "warmup", weight: 40, reps: 8, side: "left" })], "s"),
    entry("own", [set({ weight: 80, reps: 5, rpe: 8 })], "s"),
    entry("unused", []),
  ]),
  "t",
);
template.exercises.pop();
const text = writeTemplate(template, [own, { ...own, id: "other" }]);
const file = () => JSON.parse(text) as { template: { exercises: Record<string, unknown>[] } } & Record<string, unknown>;

describe("sharing a template", () => {
  it("travels in a link with its own exercises and arrives under new ids", () => {
    const link = templateLink(text, "https://example.org/mighty/");
    expect(link).toMatch(/^https:\/\/example\.org\/mighty\/#template=[A-Za-z0-9_-]+$/);
    const read = readTemplate(` ${link} `, [bench])!;
    expect(read.exercises.map((item) => [item.id, item.name, item.image])).toEqual([["own", own.name, undefined]]);
    expect(read.template.name).toBe("Beine");
    expect(read.template.id).not.toBe("t");
    const [first, second] = read.template.exercises;
    expect(first!.supersetId).toBe(second!.supersetId);
    expect(first!.supersetId).not.toBe("s");
    expect(first!.sets[0]).toMatchObject({ type: "warmup", weight: 40, side: "left", done: false });
  });

  it("uses an exercise that is already there", () => {
    const mine = { ...own, id: "mine", name: own.name.toUpperCase() };
    const read = readTemplate(text, [bench, mine])!;
    expect([read.exercises, read.template.exercises[1]!.exerciseId]).toEqual([[], "mine"]);
  });

  it("refuses broken input", () => {
    const broken = [
      "",
      "hello",
      "[]",
      "#template=@@",
      "x".repeat(300_000),
      JSON.stringify({ ...file(), app: "other" }),
      JSON.stringify({ ...file(), exercises: {} }),
      JSON.stringify({ ...file(), exercises: [{ ...own, equipment: "spoon" }] }),
      JSON.stringify({ ...file(), template: { ...file().template, name: " " } }),
    ];
    expect(broken.map((input) => readTemplate(input, [bench]))).toEqual(broken.map(() => null));
    // An exercise nobody defines
    expect(readTemplate(text, [])).toBeNull();
  });

  it("drops values that make no sense", () => {
    const odd = file();
    odd.template.exercises[0] = { exerciseId: "bench", notes: 5, sets: [{ type: "normal", weight: -1, reps: "a" }] };
    odd.exercises = [{ ...own, primary: undefined, secondary: ["chest", "tail"] }];
    const read = readTemplate(JSON.stringify(odd), [bench])!;
    expect(read.template.exercises[0]).toMatchObject({ notes: "", supersetId: null, restSeconds: null });
    expect(read.template.exercises[0]!.sets[0]).toMatchObject({ weight: null, reps: null, side: null });
    expect([read.exercises[0]!.primary, read.exercises[0]!.secondary]).toEqual([[], ["chest"]]);
  });
});
