/** One-sided exercises log a left and a right set that belong together and share their number. */
import { createSet } from "./workout";
import type { SetEntry } from "./types";

/** Where the second set of each pair is: a left and a right one next to each other, in either order. */
export function secondsOfPairs(sets: SetEntry[]): boolean[] {
  const second: boolean[] = [];
  sets.forEach((set, index) => {
    const before = sets[index - 1];
    second.push(
      !second[index - 1] && !!set.side && !!before?.side && set.side !== before.side && set.type === before.type,
    );
  });
  return second;
}

/** The other side of the set at this place, if it has one. */
export function partnerOf(sets: SetEntry[], index: number): SetEntry | null {
  const second = secondsOfPairs(sets);
  if (second[index]) {
    return sets[index - 1]!;
  }
  return second[index + 1] ? sets[index + 1]! : null;
}

const isBlank = (set: SetEntry): boolean =>
  !set.done && [set.weight, set.reps, set.distance, set.seconds].every((value) => value === null);

/**
 * The sets after one more pair was added, each side prefilled from its own last set. An untouched set
 * without a side becomes the left one of the first pair.
 */
export function withPair(sets: SetEntry[]): SetEntry[] {
  const last = sets.at(-1);
  if (last && !last.side && isBlank(last)) {
    return [...sets.slice(0, -1), { ...last, side: "left" }, createSet({ ...last, side: "right" })];
  }
  const type = !last || last.type === "warmup" ? "normal" : last.type;
  const next = (side: "left" | "right") => {
    const from = sets.findLast((set) => set.side === side) ?? last;
    return createSet({ ...from, rpe: null, type, side });
  };
  return [...sets, next("left"), next("right")];
}
