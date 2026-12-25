import { describe, expect, it } from "vitest";
import { recoveryOf } from "../../src/core/insights";
import { entry, set, workout } from "./data";

const HOUR = 3_600_000;
const usage = (id: string) =>
  id === "squat" ? { primary: ["quads" as const], secondary: ["abs" as const] } : undefined;

describe("muscle recovery", () => {
  const done = workout("a", 1, [
    entry("squat", [
      set({ done: true, rpe: 9.5 }),
      set({ done: true }),
      set({ done: true, rpe: 6 }),
      set({ done: true, type: "warmup" }),
    ]),
    entry("unknown", [set({ done: true })]),
  ]);
  const end = done.endedAt ?? done.startedAt;
  const at = (hours: number) =>
    Object.fromEntries(recoveryOf([done], usage, end + hours * HOUR).map((item) => [item.muscle, item.recovered]));

  it("fades with time, by effort and share, with slow muscles taking longer", () => {
    expect([at(0).quads, at(0).abs, at(0).chest]).toEqual([0.5, 0.75, 1]);
    expect(at(36).quads).toBe(0.75);
    expect([at(48).abs, at(72).quads]).toEqual([1, 1]);
  });

  it("never goes below zero and lists the most tired first", () => {
    const heavy = workout("b", 1, [
      entry(
        "squat",
        Array.from({ length: 20 }, () => set({ done: true })),
      ),
    ]);
    const muscles = recoveryOf([heavy], usage, heavy.startedAt - HOUR);
    expect(muscles.slice(0, 2).map((item) => [item.muscle, item.recovered])).toEqual([
      ["abs", 0],
      ["quads", 0],
    ]);
  });

  it("counts from the start where there is no end", () => {
    const open = { ...done, endedAt: null };
    expect(recoveryOf([open], usage, open.startedAt)[0]).toEqual({ muscle: "quads", recovered: 0.5 });
  });
});
