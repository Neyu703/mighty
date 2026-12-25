import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "../../src/core/settings";
import type { Template, Workout } from "../../src/core/types";
import { estimatedMinutes } from "../../src/features/templates/logic";
import { entry, set, workout } from "./data";

const template = (sets = 3): Template => ({
  id: "push",
  name: "Push",
  notes: "",
  exercises: sets
    ? [
        entry(
          "bench",
          Array.from({ length: sets }, () => set()),
        ),
      ]
    : [],
});

const session = (minutes: number, changes: Partial<Workout> = {}): Workout => ({
  ...workout("s", 0, []),
  templateId: "push",
  endedAt: minutes * 60_000,
  ...changes,
});

describe("estimatedMinutes", () => {
  it("says nothing about a template without sets", () => {
    expect(estimatedMinutes(template(0), [session(40)], DEFAULT_SETTINGS)).toBeNull();
  });

  it("guesses from sets and rests while there is no session", () => {
    // 6 sets of 40 s and 120 s rest plus 60 s to set up: 17 minutes
    expect(estimatedMinutes(template(6), [], DEFAULT_SETTINGS)).toBe(15);
    expect(estimatedMinutes(template(1), [], { ...DEFAULT_SETTINGS, restSeconds: 0 })).toBe(5);
  });

  it("takes the median of the latest sessions, odd and even", () => {
    expect(estimatedMinutes(template(), [session(30), session(52), session(90)], DEFAULT_SETTINGS)).toBe(50);
    expect(estimatedMinutes(template(), [session(40), session(50)], DEFAULT_SETTINGS)).toBe(45);
    const many = [30, 30, 30, 30, 30, 90, 90, 90, 90, 90, 90].map((minutes) => session(minutes));
    expect(estimatedMinutes(template(), many, DEFAULT_SETTINGS)).toBe(30);
  });

  it("ignores other templates and sessions that were never ended", () => {
    const others = [session(600), session(0), session(40, { templateId: "pull" }), session(25)];
    expect(estimatedMinutes(template(), others, DEFAULT_SETTINGS)).toBe(25);
    const unnamed = [session(55, { templateId: undefined, name: "Push" })];
    expect(estimatedMinutes(template(), unnamed, DEFAULT_SETTINGS)).toBe(55);
  });
});
