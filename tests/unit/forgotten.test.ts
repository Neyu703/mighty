import { describe, expect, it } from "vitest";
import { createSet, forgottenEnd } from "../../src/core/workout";
import { entry, set, workout } from "./data";

const MINUTE = 60_000;

describe("a forgotten workout", () => {
  const running = workout("a", 1, [
    entry("bench", [
      set({ done: true, doneAt: 10 * MINUTE }),
      set({ done: true, doneAt: 30 * MINUTE }),
      set({ done: false, doneAt: 90 * MINUTE }),
    ]),
  ]);

  it("ends at the last ticked set once it is long enough ago", () => {
    expect(forgottenEnd(running, 50 * MINUTE, 20)).toBe(30 * MINUTE);
    expect(forgottenEnd(running, 49 * MINUTE, 20)).toBeNull();
    expect(forgottenEnd(running, 500 * MINUTE, 0)).toBeNull();
  });

  it("is not guessed without timestamps, and copies start without one", () => {
    expect(forgottenEnd(workout("b", 1, [entry("bench", [set({ done: true })])]), 500 * MINUTE, 20)).toBeNull();
    expect(createSet({ doneAt: 5 }).doneAt).toBeUndefined();
  });
});
