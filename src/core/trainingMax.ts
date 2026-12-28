/** Sets given as a share of a training max, turned into weights that can be loaded. */
import { atMost, type Supply } from "./plates";
import { countsForRecords, estimate1RM, type Session } from "./stats";
import type { WeightUnit, Workout } from "./types";
import { fromKg, toKg } from "./units";

/** Kilograms per exercise id. */
export type TrainingMaxes = Record<string, number>;

export const parseMaxes = (stored: unknown): TrainingMaxes | undefined =>
  typeof stored === "object" && stored !== null
    ? (Object.fromEntries(
        Object.entries(stored).filter(([, max]) => typeof max === "number" && max > 0),
      ) as TrainingMaxes)
    : undefined;

/** No value removes it. */
export function withMax(maxes: TrainingMaxes, exerciseId: string, max: number | null): TrainingMaxes {
  const { [exerciseId]: _removed, ...others } = maxes;
  return max && max > 0 ? { ...others, [exerciseId]: max } : others;
}

/** The best estimated one-rep max in the history, in kilograms; null without a usable set. */
export function estimatedMax(history: readonly Session[]): number | null {
  const best = Math.max(
    0,
    ...history.flatMap((session) =>
      session.sets.filter(countsForRecords).map((set) => estimate1RM(set.weight ?? 0, set.reps ?? 0)),
    ),
  );
  return best > 0 ? best : null;
}

export interface PercentInput {
  /** Kilograms. */
  max: number;
  percent: number;
  unit: WeightUnit;
  /** Smallest step of the equipment in the chosen unit, used where any multiple exists. */
  step: number;
  loading: Supply | null;
}

/** @returns kilograms, rounded down to what can be loaded */
export function percentWeight({ max, percent, unit, step, loading }: PercentInput): number {
  const wanted = (fromKg(max, unit) * percent) / 100;
  return toKg(loading ? atMost(wanted, loading) : Math.floor(wanted / step + 1e-6) * step, unit);
}

/**
 * Fills in the weights of percentage sets. Exercises without a training max keep what the template
 * says.
 * @param weightOf null leaves the set as it is
 */
export function withPercentages(
  workout: Workout,
  maxes: TrainingMaxes,
  weightOf: (exerciseId: string, max: number, percent: number) => number | null,
): Workout {
  return {
    ...workout,
    exercises: workout.exercises.map((entry) => {
      const max = maxes[entry.exerciseId];
      return max === undefined
        ? entry
        : {
            ...entry,
            sets: entry.sets.map((set) => {
              const weight = set.percent ? weightOf(entry.exerciseId, max, set.percent) : null;
              return weight === null ? set : { ...set, weight };
            }),
          };
    }),
  };
}
