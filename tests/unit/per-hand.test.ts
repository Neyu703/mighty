import { describe, expect, it } from "vitest";
import { movedWeight } from "../../src/core/body";
import { recordRows, summaryOf } from "../../src/core/records";
import { sessionsOf, workoutVolume } from "../../src/core/stats";
import type { RootState } from "../../src/store";
import { selectVolumeFactor } from "../../src/store/selectors";
import { entry, set, workout } from "./data";

describe("weight per hand", () => {
  it("counts the logged weight twice, not the body", () => {
    const done = workout("a", 1, [entry("curl", [set({ done: true, weight: 10, reps: 8 })])]);
    expect(
      workoutVolume(
        done,
        () => "weightReps",
        0,
        () => 2,
      ),
    ).toBe(160);
    expect(
      workoutVolume(
        done,
        () => "weightedBodyweight",
        80,
        () => 2,
      ),
    ).toBe(800);
    expect(workoutVolume(done, () => "weightReps")).toBe(80);
  });
});

describe("the best session", () => {
  it("counts both hands and leaves the weight records alone", () => {
    const done = workout("a", 1, [entry("curl", [set({ done: true, weight: 10, reps: 8 })])]);
    const rows = recordRows(sessionsOf([done], "curl"), "weightReps", 2);
    expect(rows.find((row) => row.kind === "bestSession")?.value).toBe(160);
    expect(rows.find((row) => row.kind === "maxWeight")?.value).toBe(10);
    expect(
      summaryOf(
        done,
        [],
        () => "weightReps",
        () => 2,
      )[0]!.firstTime,
    ).toBe(true);
  });
});

describe("the volume factor", () => {
  it("is two only for exercises marked as per hand", () => {
    const factor = selectVolumeFactor({ settings: { perHandExercises: ["curl"] } } as unknown as RootState);
    expect([factor("curl"), factor("bench")]).toEqual([2, 1]);
    expect(movedWeight(null, "weightReps", 0)).toBe(0);
  });
});
