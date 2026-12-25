import { describe, expect, it } from "vitest";
import { editorSlice } from "../../src/store/slices";
import { nextPair, restsAfterSide, setNumbers } from "../../src/core/sides";
import { createSet } from "../../src/core/workout";

const left = createSet({ side: "left", weight: 10 });
const right = createSet({ side: "right", weight: 12 });

describe("sides", () => {
  it("numbers a pair once", () => {
    const warmup = createSet({ type: "warmup" });
    expect(setNumbers([warmup, left, right, left, right, createSet()])).toEqual([0, 1, 1, 2, 2, 3]);
  });

  it("adds a left and a right set from their own side", () => {
    expect(nextPair([left, right]).map(({ side, weight }) => [side, weight])).toEqual([
      ["left", 10],
      ["right", 12],
    ]);
    expect(nextPair([]).map((set) => set.side)).toEqual(["left", "right"]);
    expect(nextPair([createSet({ type: "warmup", weight: 5 })])[1]).toMatchObject({ type: "normal", weight: 5 });
    expect(nextPair([createSet({ type: "drop" })])[0]?.type).toBe("drop");
  });

  it("rests after the pair unless each side rests", () => {
    expect(restsAfterSide([left, right], 0, false)).toBe(false);
    expect(restsAfterSide([left, right], 0, true)).toBe(true);
    expect(restsAfterSide([left, right], 1, false)).toBe(true);
    expect(restsAfterSide([left, { ...right, done: true }], 0, false)).toBe(true);
  });
});

describe("adding a pair in the editor", () => {
  it("adds both sides at once", () => {
    const entry = { id: "e", exerciseId: "x", notes: "", supersetId: null, restSeconds: null, sets: [] };
    const workout = { id: "w", name: "W", startedAt: 0, endedAt: null, notes: "", exercises: [entry] };
    const started = editorSlice.reducer(undefined, editorSlice.actions.workoutStarted(workout));
    const next = editorSlice.reducer(
      started,
      editorSlice.actions.setAdded({ target: "workout", entryId: "e", sides: true }),
    );
    expect(next.workout?.exercises[0]?.sets.map((set) => set.side)).toEqual(["left", "right"]);
  });
});
