import { describe, expect, it } from "vitest";
import { searchWorkouts } from "../../src/core/search";
import { entry, set, workout } from "./data";

const push = {
  ...workout("push", 1, [{ ...entry("bench", [set({ notes: "shoulder hurt" })]), notes: "Grip wide" }]),
  notes: "slept badly",
};
const all = [push, workout("legs", 2, [entry("squat", [set()])])];
const find = (query: string) =>
  searchWorkouts(all, query, (id) => id.toUpperCase()).map((match) => [match.workout.id, match.notes]);

describe("workout search", () => {
  it("keeps everything for a blank query", () => {
    expect(find("  ")).toEqual([
      ["push", []],
      ["legs", []],
    ]);
  });

  it("matches names without quoting notes", () => {
    expect(find("BENCH")).toEqual([["push", []]]);
    expect(find("legs")).toEqual([["legs", []]]);
  });

  it("matches workout, exercise and set notes", () => {
    expect(find("hurt")).toEqual([["push", ["shoulder hurt"]]]);
    expect(find("grip")).toEqual([["push", ["Grip wide"]]]);
    expect(find("slept")).toEqual([["push", ["slept badly"]]]);
    expect(find("nothing")).toEqual([]);
  });
});
