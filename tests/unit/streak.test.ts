import { describe, expect, it } from "vitest";
import { streakOf } from "../../src/core/insights";
import { workout } from "./data";

// Weeks are counted from their Monday; 29 March 2026 is the European clock change
const at = (month: number, day: number) => new Date(2026, month - 1, day, 12).getTime();
const history = [at(3, 17), at(3, 19), at(3, 24), at(3, 27), at(4, 1)].map((time) => workout(String(time), time, []));

describe("streak", () => {
  it("counts past weeks that met the goal and adds the running one once it does", () => {
    expect(streakOf(history, 2, at(4, 2))).toEqual({ done: 1, weeks: 2 });
    const met = [...history, workout("extra", at(4, 2), [])];
    expect(streakOf(met, 2, at(4, 2))).toEqual({ done: 2, weeks: 3 });
  });

  it("ends at a week that missed and is off without a goal", () => {
    expect(streakOf(history, 2, at(4, 14))).toEqual({ done: 0, weeks: 0 });
    expect(streakOf(history, 0, at(4, 2))).toEqual({ done: 1, weeks: 0 });
    expect(streakOf([], 3, at(4, 2))).toEqual({ done: 0, weeks: 0 });
  });
});
