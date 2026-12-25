import { describe, expect, it } from "vitest";
import { fromDateTimeInput, isPastTime, minutesOf, toDateTimeInput, withTime } from "../../src/core/workoutTime";
import { workout } from "./data";

const now = new Date(2026, 2, 9, 18, 30).getTime();
const hour = 3_600_000;

describe("time of a past workout", () => {
  it("has to lie in the past and last between a minute and a day", () => {
    expect(isPastTime(now - hour, 60, now)).toBe(true);
    expect(isPastTime(now - hour, 61, now)).toBe(false);
    expect([0, 1.5, 1441].map((minutes) => isPastTime(now - 48 * hour, minutes, now))).toEqual([false, false, false]);
    expect(isPastTime(Number.NaN, 60, now)).toBe(false);
  });

  it("sets start and end", () => {
    const moved = withTime(workout("w", 1, []), now - 2 * hour, 45);
    expect([moved.startedAt, moved.endedAt]).toEqual([now - 2 * hour, now - 2 * hour + 45 * 60_000]);
    expect(minutesOf(moved)).toBe(45);
    expect(minutesOf({ ...moved, endedAt: null })).toBe(1);
  });

  it("reads and writes the local time of the field", () => {
    expect(toDateTimeInput(now)).toBe("2026-03-09T18:30");
    expect(fromDateTimeInput("2026-03-09T18:30")).toBe(now);
    expect(fromDateTimeInput("")).toBeNaN();
  });
});
