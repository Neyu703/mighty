import { describe, expect, it } from "vitest";
import { upgradeSettings } from "../../src/core/settings";
import { firstReached, goalRecordOf, sessionsOf } from "../../src/core/stats";
import { withGoal } from "../../src/settings/insights";
import { entry, set, workout } from "./data";

const sessions = sessionsOf(
  [
    workout("a", 1, [entry("bench", [set({ weight: 120, reps: 1, type: "warmup" }), set({ weight: 90, reps: 5 })])]),
    workout("b", 8, [entry("bench", [set({ weight: 100, reps: 2 })])]),
    workout("c", 15, [entry("bench", [set({ weight: 102, reps: 1 })])]),
  ],
  "bench",
);

describe("goals", () => {
  it("dates the first working set that got there", () => {
    expect(goalRecordOf("weightReps")).toBe("maxWeight");
    const reached = firstReached(sessions, "maxWeight", 100);
    expect(reached).toBe(sessions[1]!.startedAt);
    expect(firstReached(sessions, "maxWeight", 110)).toBeNull();
  });

  it("sets, removes and ignores broken ones", () => {
    const goals = withGoal({}, "bench", { value: 100, due: null });
    expect(goals).toEqual({ bench: { value: 100, due: null } });
    expect(withGoal(goals, "bench", null)).toEqual({});
    expect(withGoal(goals, "bench", { value: 0, due: null })).toEqual({});
    const stored = {
      ok: { value: 1, due: 2 },
      zero: { value: 0, due: null },
      text: { value: 1, due: "x" },
      none: null,
    };
    expect(upgradeSettings({ goals: stored as never }).goals).toEqual({ ok: { value: 1, due: 2 } });
    expect(upgradeSettings({ goals: 3 as never }).goals).toEqual({});
  });
});
