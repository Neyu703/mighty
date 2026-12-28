import { describe, expect, it } from "vitest";
import { weighedBy } from "../../src/core/body";
import { dayLevels } from "../../src/core/calendar";
import type { BodyEntry } from "../../src/core/types";
import { createAppStore } from "../../src/store";
import { selectWeighedBy } from "../../src/store/selectors";
import { bodySlice } from "../../src/store/slices";
import { entry, set, workout } from "./data";

const june = (day: number, hour = 0) => new Date(2026, 5, day, hour).getTime();
const sets = (count: number) => [
  entry("bench", [set({ type: "warmup" }), ...Array.from({ length: count }, () => set())]),
];

describe("a year of training", () => {
  it("grades the days by their working sets against the best one", () => {
    const levels = dayLevels([
      workout("a", june(1, 9), sets(12)),
      workout("b", june(1, 18), sets(6)),
      workout("c", june(3, 9), sets(12)),
      workout("d", june(5, 9), sets(6)),
      workout("e", june(7, 9), sets(0)),
    ]);
    expect([...levels]).toEqual([
      [june(1), 3],
      [june(3), 2],
      [june(5), 1],
      [june(7), 1],
    ]);
    expect(dayLevels([workout("e", june(7, 9), sets(0))]).get(june(7))).toBe(1);
  });
});

describe("the body weight a lift is compared with", () => {
  const weights: BodyEntry[] = [
    { id: "a", kind: "weight", time: june(3, 12), value: 80 },
    { id: "b", kind: "weight", time: june(10, 12), value: 82 },
  ];

  it("is the last one up to that day, never a later one", () => {
    expect([2, 3, 9, 10, 20].map((day) => weighedBy(weights, june(day, 8)))).toEqual([null, 80, 80, 82, 82]);
  });

  it("does not depend on whether body weight counts into the volume", () => {
    const store = createAppStore();
    store.dispatch(bodySlice.actions.saved([...weights].reverse()));
    store.dispatch(bodySlice.actions.saved([{ id: "w", kind: "waist", time: june(9), value: 90 }]));
    expect(selectWeighedBy(store.getState())(june(9, 8))).toBe(80);
  });
});
