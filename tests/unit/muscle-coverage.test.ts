import { describe, expect, it } from "vitest";
import { coveredMuscles } from "../../src/core/insights";
import { bench, entry, set } from "./data";

describe("muscles of a plan", () => {
  it("counts working sets, ticked or not, assisting muscles in part", () => {
    const plan = { exercises: [entry("bench", [set(), set(), set({ type: "warmup" })]), entry("unknown", [set()])] };
    const covered = coveredMuscles(plan, (id) => (id === "bench" ? bench : undefined));
    expect(covered[0]).toEqual({ muscle: "chest", sets: 2 });
    expect(covered.slice(1).every((item) => item.sets > 0 && item.sets < 2)).toBe(true);
  });
});
