import { describe, expect, it } from "vitest";
import { blocksOf, movedBlock } from "../../src/core/workout";
import { editorSlice } from "../../src/store/slices";
import { entry, workout } from "./data";

const list = [entry("a", []), entry("b", [], "s"), entry("c", [], "s"), entry("d", [])];
const ids = (exercises: typeof list) => exercises.map((item) => item.exerciseId).join("");

describe("moving exercises", () => {
  it("keeps a superset together", () => {
    expect(blocksOf(list).map(ids)).toEqual(["a", "bc", "d"]);
    expect(ids(movedBlock(list, 1, 0))).toBe("bcad");
    expect(ids(movedBlock(list, 0, 2))).toBe("bcda");
    expect(ids(movedBlock(list, 9, 0))).toBe("abcd");
  });

  it("is applied to the open document", () => {
    const state = { ...editorSlice.getInitialState(), workout: workout("w", 1, list) };
    const move = editorSlice.actions.blockMoved({ target: "workout", from: 2, to: 0 });
    expect(ids(editorSlice.reducer(state, move).workout!.exercises)).toBe("dabc");
    const none = editorSlice.actions.blockMoved({ target: "template", from: 0, to: 1 });
    expect(editorSlice.reducer(state, none)).toEqual(state);
  });
});
