import { BREAK_DAYS, MAX_RPE_TO_PROGRESS, REP_RANGES, WEIGHT_STEPS } from "../data/progression";
import type { Exercise, SetEntry, WeightUnit } from "./types";
import { fromKg, toKg } from "./units";

export interface Suggestion {
  /** Kilograms; null for exercises without weight. */
  weight: number | null;
  reps: number;
  reason:
    | { kind: "moreWeight"; sets: number; reps: number }
    | { kind: "lessAssistance"; sets: number; reps: number }
    | { kind: "moreReps"; reps: number; top: number }
    | { kind: "afterBreak"; days: number };
}

/** The range for an exercise: its own, or the default band that the best last set falls into. */
export function repRange(exercise: Exercise, mostReps: number): [number, number] {
  if (exercise.repRange) {
    return exercise.repRange;
  }
  return REP_RANGES.find((band) => mostReps <= band.upTo)!.range;
}

/**
 * Double progression from the last session: keep the weight and add reps until every working set
 * reaches the top of the range, then take the next loadable step and start at the bottom again.
 * @param daysSince days since that session
 * @returns null when there is nothing to base a suggestion on
 */
export function suggest(
  exercise: Exercise,
  last: SetEntry[] | undefined,
  unit: WeightUnit,
  daysSince = 0,
  own: { steps?: Partial<Record<Exercise["equipment"], number>>; range?: [number, number] } = {},
): Suggestion | null {
  const { measurement } = exercise;
  const weighted = measurement === "weightReps" || measurement === "weightedBodyweight" || measurement === "assisted";
  if (!weighted && measurement !== "reps") {
    return null;
  }
  const working = (last ?? []).filter((set) => set.type === "normal" || set.type === "failure");
  const done = working.filter((set) => set.reps !== null);
  if (done.length === 0) {
    return null;
  }
  // The top set decides; back-off sets at lower weight do not. Assisted machines count the other way round.
  const loads = done.map((set) => set.weight ?? 0);
  const load = measurement === "assisted" ? Math.min(...loads) : Math.max(...loads);
  const top = done.filter((set) => (set.weight ?? 0) === load);
  const lowest = Math.min(...top.map((set) => set.reps!));
  const [bottom, ceiling] =
    exercise.repRange ?? own.range ?? repRange(exercise, Math.max(...top.map((set) => set.reps!)));
  const weight = weighted ? load : null;

  if (daysSince >= BREAK_DAYS) {
    return { weight, reps: lowest, reason: { kind: "afterBreak", days: daysSince } };
  }
  if (!weighted) {
    return { weight, reps: lowest + 1, reason: { kind: "moreReps", reps: lowest + 1, top: lowest + 1 } };
  }
  const hardest = Math.max(0, ...top.map((set) => set.rpe ?? 0));
  if (lowest < ceiling || hardest > MAX_RPE_TO_PROGRESS) {
    const reps = Math.min(lowest + 1, ceiling);
    return { weight, reps, reason: { kind: "moreReps", reps, top: ceiling } };
  }
  const step = own.steps?.[exercise.equipment] ?? WEIGHT_STEPS[exercise.equipment][unit];
  const assisted = measurement === "assisted";
  const next = Math.max(0, fromKg(load, unit) + (assisted ? -step : step));
  return {
    weight: toKg(next, unit),
    reps: bottom,
    reason: { kind: assisted ? "lessAssistance" : "moreWeight", sets: top.length, reps: lowest },
  };
}
