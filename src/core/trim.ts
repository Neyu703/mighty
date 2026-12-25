/**
 * Fits a workout into the time there is: accessories are paired first, then lose sets, then are left out;
 * the main lifts only lose sets in the end. The given exercises stay untouched.
 */
import { TRIM } from "../data/trim";
import { newId } from "./ids";
import type { SetEntry, WorkoutExercise } from "./types";
import { restsAfter } from "./workout";

export type Cut =
  | { kind: "superset"; entryIds: [string, string] }
  | { kind: "sets"; entryId: string; count: number }
  | { kind: "drop"; entryId: string };

export interface Trimmed {
  exercises: WorkoutExercise[];
  cuts: Cut[];
  /** Estimate for what is left. */
  seconds: number;
}

/** Rest after a set of this entry in seconds. */
export type RestFor = (entry: WorkoutExercise, set: SetEntry) => number;

export const estimatedSeconds = (exercises: WorkoutExercise[], rest: RestFor): number =>
  exercises.reduce(
    (total, entry, index) =>
      total +
      entry.sets.reduce(
        (sum, set) => sum + (set.seconds ?? TRIM.workSeconds) + (restsAfter(exercises, index) ? rest(entry, set) : 0),
        0,
      ),
    0,
  );

const working = (entry: WorkoutExercise): number => entry.sets.filter((set) => set.type !== "warmup").length;

function withoutLastSet(entry: WorkoutExercise): WorkoutExercise {
  const last = entry.sets.findLastIndex((set) => set.type !== "warmup");
  return { ...entry, sets: entry.sets.filter((_, index) => index !== last) };
}

/** A superset needs two members; one left alone is an ordinary exercise again. */
const ungroupSingles = (exercises: WorkoutExercise[]): WorkoutExercise[] =>
  exercises.map((entry) =>
    entry.supersetId !== null && exercises.filter((other) => other.supersetId === entry.supersetId).length < 2
      ? { ...entry, supersetId: null }
      : entry,
  );

/** The next single change that saves time; null when nothing is left to give up. */
function nextCut(exercises: WorkoutExercise[]): { exercises: WorkoutExercise[]; cut: Cut } | null {
  const mains = Math.min(TRIM.mainExercises, exercises.length);
  for (let index = exercises.length - 1; index > mains; index--) {
    const [first, second] = [exercises[index - 1]!, exercises[index]!];
    if (first.supersetId === null && second.supersetId === null) {
      const supersetId = newId();
      return {
        exercises: exercises.map((entry) => (entry === first || entry === second ? { ...entry, supersetId } : entry)),
        cut: { kind: "superset", entryIds: [first.id, second.id] },
      };
    }
  }
  const fewerSets = (from: number, to: number) => {
    // The exercise with the most sets gives one up first, the lowest one on a tie
    const fullest = exercises
      .slice(from, to)
      .filter((entry) => working(entry) > TRIM.minSets)
      .reduce<WorkoutExercise | null>(
        (most, entry) => (most === null || working(entry) >= working(most) ? entry : most),
        null,
      );
    return (
      fullest && {
        exercises: exercises.map((entry) => (entry === fullest ? withoutLastSet(entry) : entry)),
        cut: { kind: "sets" as const, entryId: fullest.id, count: 1 },
      }
    );
  };
  const dropLast = () => {
    const last = exercises.at(-1)!;
    return { exercises: ungroupSingles(exercises.slice(0, -1)), cut: { kind: "drop" as const, entryId: last.id } };
  };
  return fewerSets(mains, exercises.length) ?? (exercises.length > mains ? dropLast() : fewerSets(0, mains));
}

/** One line per change: set cuts of an exercise add up, and a dropped exercise needs no other mention. */
function summed(cuts: Cut[]): Cut[] {
  const dropped = new Set(cuts.flatMap((cut) => (cut.kind === "drop" ? [cut.entryId] : [])));
  const result: Cut[] = [];
  for (const cut of cuts) {
    if (cut.kind === "superset" && !cut.entryIds.some((id) => dropped.has(id))) {
      result.push(cut);
    } else if (cut.kind === "drop") {
      result.push(cut);
    } else if (cut.kind === "sets" && !dropped.has(cut.entryId)) {
      const same = result.find((other) => other.kind === "sets" && other.entryId === cut.entryId);
      if (same?.kind === "sets") {
        same.count += cut.count;
      } else {
        result.push({ ...cut });
      }
    }
  }
  return result;
}

export function trimToTime(exercises: WorkoutExercise[], minutes: number, rest: RestFor): Trimmed {
  let current = exercises;
  const cuts: Cut[] = [];
  while (estimatedSeconds(current, rest) > minutes * 60) {
    const next = nextCut(current);
    if (!next) {
      break;
    }
    current = next.exercises;
    cuts.push(next.cut);
  }
  return { exercises: current, cuts: summed(cuts), seconds: estimatedSeconds(current, rest) };
}
