import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { dayStart, monthCells, monthStart, workoutsByDay } from "../../src/core/calendar";
import { workout } from "./data";

const zone = process.env.TZ;
beforeAll(() => {
  // A zone with summer time, so both clock changes are covered wherever the tests run
  process.env.TZ = "Europe/Berlin";
});
afterAll(() => {
  process.env.TZ = zone;
});

const dates = (cells: (number | null)[]) => cells.flatMap((cell) => (cell === null ? [] : [new Date(cell).getDate()]));

describe("calendar", () => {
  it("finds the first day of this and neighbouring months, also across a year", () => {
    const january = new Date(2026, 0, 31, 23, 30).getTime();
    expect(monthStart(january)).toBe(new Date(2026, 0, 1).getTime());
    expect(monthStart(january, -1)).toBe(new Date(2025, 11, 1).getTime());
    expect(monthStart(january, 1)).toBe(new Date(2026, 1, 1).getTime());
  });

  it("starts weeks on Monday", () => {
    // 1 June 2026 is a Monday, 1 March 2026 a Sunday
    expect(monthCells(new Date(2026, 5, 1).getTime())[0]).toBe(new Date(2026, 5, 1).getTime());
    expect(monthCells(new Date(2026, 2, 1).getTime()).indexOf(new Date(2026, 2, 1).getTime())).toBe(6);
  });

  it("keeps every day exactly once across both clock changes", () => {
    for (const [month, length] of [
      [2, 31],
      [9, 31],
    ] as const) {
      const cells = monthCells(new Date(2026, month, 1).getTime());
      expect(dates(cells)).toEqual(Array.from({ length }, (_, index) => index + 1));
      expect(cells.every((cell) => cell === null || new Date(cell).getHours() === 0)).toBe(true);
    }
  });

  it("groups workouts by the local day they started", () => {
    const late = workout("late", new Date(2026, 2, 29, 23, 59).getTime(), []);
    const early = workout("early", new Date(2026, 2, 29, 0, 1).getTime(), []);
    const next = workout("next", new Date(2026, 2, 30, 0, 1).getTime(), []);
    const days = workoutsByDay([late, early, next]);
    expect(days.get(new Date(2026, 2, 29).getTime())).toEqual([late, early]);
    expect(days.get(dayStart(next.startedAt))).toEqual([next]);
    expect(days.size).toBe(2);
  });
});
