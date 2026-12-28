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

  it("forgives typos in names and notes when nothing fits as typed", () => {
    expect(find("bnech")).toEqual([["push", []]]);
    expect(find("shuolder hrut")).toEqual([["push", ["shoulder hurt"]]]);
  });

  it("puts words together that stand in different places of a workout", () => {
    expect(find("bench slept")).toEqual([["push", ["slept badly"]]]);
    expect(find("squat slept")).toEqual([]);
  });

  it("knows the short forms of the gym", () => {
    const named = (query: string) => searchWorkouts(all, query, () => "Overhead Press (Barbell)").length;
    expect([named("OHP"), named("RDL")]).toEqual([2, 0]);
  });
});
