/** Exercises logged per side: a left and a right set that share their number. */
import { createSet } from "./workout";
import type { SetEntry } from "./types";

const pairs = (first: SetEntry | undefined, second: SetEntry | undefined): boolean =>
  first?.side === "left" && second?.side === "right" && first.type !== "warmup" && second.type !== "warmup";

/** The working number of every set; the right side of a pair repeats the one of the left. */
export function setNumbers(sets: SetEntry[]): number[] {
  let working = 0;
  return sets.map((set, position) => {
    if (set.type !== "warmup" && !pairs(sets[position - 1], set)) {
      working++;
    }
    return working;
  });
}

/** The next pair, each side filled from the last set of that side. */
export function nextPair(sets: SetEntry[]): SetEntry[] {
  return (["left", "right"] as const).map((side) => {
    const last = sets.findLast((set) => set.side === side) ?? sets.at(-1);
    const type = !last || last.type === "warmup" ? "normal" : last.type;
    return createSet({ ...last, rpe: null, type, side });
  });
}

/** Whether rest follows this set: after the left side only if wanted, or if no right side is open. */
export function restsAfterSide(sets: SetEntry[], position: number, eachSide: boolean): boolean {
  const next = sets[position + 1];
  return eachSide || next?.done !== false || !pairs(sets[position], next);
}
