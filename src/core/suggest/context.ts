import { REP_RANGES } from "../../data/progression";
import { MEASUREMENTS, type SetField } from "../../data/measurements";
import type { Session } from "../stats";
import type { Exercise } from "../types";
import type { RuleContext, SuggestInput, TopSets } from "./types";

const DAY = 86_400_000;

/** The range for an exercise: its own, or the default band that the best last set falls into. */
export function repRange(exercise: Exercise, mostReps: number): [number, number] {
  if (exercise.repRange) {
    return exercise.repRange;
  }
  return REP_RANGES.find((band) => mostReps <= band.upTo)!.range;
}

/**
 * The working sets at the hardest load of a session; warm-ups, drop sets and back-off sets do not
 * count. On assisted machines the smallest counterweight is the hardest.
 * @returns null when the session holds no usable set
 */
export function topSets(exercise: Exercise, session: Session): TopSets | null {
  const counted: SetField = exercise.measurement.endsWith("uration") ? "seconds" : "reps";
  const done = session.sets.filter((set) => (set.type === "normal" || set.type === "failure") && set[counted] !== null);
  if (done.length === 0) {
    return null;
  }
  const loads = done.map((set) => set.weight ?? 0);
  const load = exercise.measurement === "assisted" ? Math.min(...loads) : Math.max(...loads);
  return { load, sets: done.filter((set) => (set.weight ?? 0) === load) };
}

/** @returns null when there is nothing to base a suggestion on */
export function buildContext(input: SuggestInput): RuleContext | null {
  const { exercise, history, now } = input;
  const last = history[0];
  const top = last && topSets(exercise, last);
  // Distance has no sensible next step yet
  if (!top || exercise.measurement === "distanceDuration") {
    return null;
  }
  const reps = top.sets.map((set) => set.reps ?? 0);
  return {
    ...input,
    ...top,
    daysSince: Math.floor((now - last.startedAt) / DAY),
    range: input.targetRange ?? exercise.repRange ?? input.range ?? repRange(exercise, Math.max(...reps)),
    lowestReps: Math.min(...reps),
    lowestSeconds: Math.min(...top.sets.map((set) => set.seconds ?? 0)),
    weighted: MEASUREMENTS[exercise.measurement].fields.some((field) => field === "weight"),
  };
}
