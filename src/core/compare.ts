import { CHARTS, METRICS, type MetricKey } from "../data/insights";
import type { Measurement } from "../data/measurements";
import { seriesOf } from "./insights";
import { sessionsOf } from "./stats";
import type { Workout } from "./types";

export interface MetricChange {
  metric: MetricKey;
  before: number;
  value: number;
  delta: number;
  /** Null when nothing changed. */
  better: boolean | null;
}

export interface ExerciseChange {
  exerciseId: string;
  /** Null when the earlier workout had no working sets of this exercise. */
  changes: MetricChange[] | null;
}

/** Which change stands next to the name: the first of these that moved. */
const HEADLINE: MetricKey[] = [
  "topWeight",
  "leastAssist",
  "best1RM",
  "totalReps",
  "bestReps",
  "volume",
  "totalDistance",
  "longestTime",
  "totalTime",
  "bestPace",
];

/** Smaller differences are rounding noise, not progress. */
const NOISE = 0.05;

export function headlineOf(changes: MetricChange[]): MetricChange | undefined {
  return HEADLINE.flatMap((metric) => changes.find((item) => item.metric === metric && item.better !== null) ?? [])[0];
}

/** The latest earlier workout with the same name. */
export function previousWorkout(workouts: Workout[], current: Workout): Workout | undefined {
  return workouts
    .filter((workout) => workout.name === current.name && workout.startedAt < current.startedAt)
    .sort((first, second) => second.startedAt - first.startedAt)[0];
}

/** Per exercise of `current` that has working sets, how its chart numbers moved since `previous`. */
export function compareWorkouts(
  current: Workout,
  previous: Workout,
  measurementOf: (exerciseId: string) => Measurement,
): ExerciseChange[] {
  return [...new Set(current.exercises.map((entry) => entry.exerciseId))].flatMap((exerciseId): ExerciseChange[] => {
    const valuesIn = (workout: Workout) =>
      CHARTS[measurementOf(exerciseId)].flatMap((metric) =>
        seriesOf(sessionsOf([workout], exerciseId), metric).map((point) => ({ metric, value: point.value })),
      );
    const now = valuesIn(current);
    if (now.length === 0) {
      return [];
    }
    const before = new Map(valuesIn(previous).map((item) => [item.metric, item.value]));
    if (before.size === 0) {
      return [{ exerciseId, changes: null }];
    }
    const changes = now.flatMap(({ metric, value }) => {
      const earlier = before.get(metric);
      if (earlier === undefined) {
        return [];
      }
      const delta = Math.abs(value - earlier) < NOISE ? 0 : value - earlier;
      const lowerIsBetter = METRICS[metric].combine === "min";
      return [{ metric, before: earlier, value, delta, better: delta === 0 ? null : delta < 0 === lowerIsBetter }];
    });
    return [{ exerciseId, changes }];
  });
}
