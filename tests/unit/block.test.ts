import { describe, expect, it } from "vitest";
import { blockTemplate, defaultBlock, fittedBlock } from "../../src/core/block";
import { sessionAt } from "../../src/core/programme";
import type { Programme, Template } from "../../src/core/types";
import { createSet } from "../../src/core/workout";

const week = (sets: number, rir = 2, deload = false) => ({ sets, rir, deload });
const template = (working: number, warmups = 0): Template => ({
  id: "t",
  name: "T",
  notes: "",
  exercises: [
    {
      id: "e",
      exerciseId: "x",
      notes: "",
      supersetId: null,
      restSeconds: null,
      sets: Array.from({ length: warmups + working }, (_, index) =>
        createSet({ type: index < warmups ? "warmup" : "normal", weight: index }),
      ),
    },
  ],
});
const setsOf = (changed: Template) => changed.exercises[0]!.sets.map((set) => set.weight);

describe("training blocks", () => {
  it("ramps sets and effort and ends with a deload", () => {
    expect(defaultBlock(6)).toEqual([week(0, 3), week(0, 3), week(1, 2), week(1, 2), week(2, 1), week(0, 4, true)]);
    expect(defaultBlock(2)).toEqual([week(0, 3), week(0, 1)]);
    expect(defaultBlock(1)).toEqual([week(0, 3)]);
  });

  it("keeps edited weeks when the length changes", () => {
    expect(fittedBlock([week(3, 0)], 2)).toEqual([week(3, 0), week(0, 1)]);
    expect(fittedBlock(defaultBlock(6), 2)).toHaveLength(2);
  });

  it("adds and removes working sets, never the warm-ups or the last one", () => {
    expect(setsOf(blockTemplate(template(2, 1), week(2)))).toEqual([0, 1, 2, 2, 2]);
    expect(setsOf(blockTemplate(template(3, 1), week(-9)))).toEqual([0, 1]);
    expect(setsOf(blockTemplate(template(3), week(0, 4, true)))).toEqual([0, 1]);
    expect(setsOf(blockTemplate(template(0, 1), week(1)))).toEqual([0]);
    const ids = blockTemplate(template(1), week(1)).exercises[0]!.sets.map((set) => set.id);
    expect(new Set(ids).size).toBe(2);
  });

  it("gives each programme session the numbers of its week", () => {
    const programme: Programme = {
      id: "p",
      name: "P",
      weeks: 3,
      step: 2.5,
      sessions: ["a"],
      startedAt: 1,
      paused: false,
      skipped: 0,
      block: defaultBlock(3),
    };
    expect(sessionAt(programme, 1)).toMatchObject({ load: 102.5, target: week(0, 1) });
    expect(sessionAt(programme, 2)).toMatchObject({ load: 90, target: { deload: true } });
    expect(sessionAt({ ...programme, block: undefined }, 2)).toEqual({ week: 3, day: 1, templateId: "a", load: 105 });
  });
});
