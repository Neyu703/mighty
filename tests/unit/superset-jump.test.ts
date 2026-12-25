import { describe, expect, it } from "vitest";
import { nextInSuperset, restsAfter } from "../../src/core/workout";
import { entry, set } from "./data";

const open = () => set();
const done = () => set({ done: true });

describe("the next exercise of a superset", () => {
  const round = [
    entry("a", [open(), open()], "s"),
    entry("b", [open()], "s"),
    entry("c", [open(), open()], "s"),
    entry("d", [open()]),
  ];

  it("goes down the group and starts over, resting at the end of a round", () => {
    expect([0, 1, 2].map((index) => nextInSuperset(round, index)?.exerciseId)).toEqual(["b", "c", "a"]);
    expect([0, 1, 2, 3].map((index) => restsAfter(round, index))).toEqual([false, false, true, true]);
    expect(nextInSuperset(round, 3)).toBeNull();
    expect(nextInSuperset(round, 9)).toBeNull();
  });

  it("skips exercises that have no set left", () => {
    const uneven = [round[0]!, entry("b", [done()], "s"), entry("c", [done()], "s")];
    expect(nextInSuperset(uneven, 0)).toBeNull();
    expect(restsAfter(uneven, 0)).toBe(true);
  });
});
