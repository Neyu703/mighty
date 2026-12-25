import { CARDIO_FIELDS } from "../../data/measurements";
import type { WeightUnit, Workout } from "../types";
import { fromKg } from "../units";
import {
  EXCHANGE_VERSION,
  type ExchangeExercise,
  type ExchangeLog,
  type ExchangeSet,
  type ExchangeWorkout,
  type FlatSet,
} from "./types";

/** Minute precision, because some formats drop the seconds. */
export const workoutKey = (startedAt: number, name: string): string => `${Math.floor(startedAt / 60_000)}|${name}`;

/** Splits into runs of neighbours, so an exercise done twice in a workout stays two blocks. */
function runsBy<Item>(items: Item[], keyOf: (item: Item) => string): Item[][] {
  const runs: Item[][] = [];
  for (const item of items) {
    const run = runs.at(-1);
    if (run && keyOf(run[0]!) === keyOf(item)) {
      run.push(item);
    } else {
      runs.push([item]);
    }
  }
  return runs;
}

function toExercise(rows: FlatSet[]): ExchangeExercise {
  const rest = rows.find((row) => row.rest)?.rest ?? null;
  return {
    name: rows[0]!.exercise,
    notes: rows.find((row) => row.exerciseNotes !== "")?.exerciseNotes ?? "",
    superset: rows[0]!.superset,
    restSeconds: rest,
    sets: rows.map((row) => {
      const { workout, startedAt, duration, workoutNotes, exercise, exerciseNotes, superset, rest: own, ...set } = row;
      return { ...set, restSeconds: own && own !== rest ? own : null };
    }),
  };
}

/** Groups the rows of a flat file into workouts and exercises. */
export function groupRows(rows: FlatSet[], unit: WeightUnit | null): ExchangeLog {
  const groups = new Map<string, FlatSet[]>();
  for (const row of rows) {
    const key = workoutKey(row.startedAt, row.workout);
    const group = groups.get(key);
    if (group) {
      group.push(row);
    } else {
      groups.set(key, [row]);
    }
  }
  const workouts = [...groups.values()].map((own): ExchangeWorkout => ({
    name: own[0]!.workout,
    startedAt: own[0]!.startedAt,
    duration: own[0]!.duration,
    notes: own.find((row) => row.workoutNotes !== "")?.workoutNotes ?? "",
    exercises: runsBy(own, (row) => row.exercise.toLowerCase()).map(toExercise),
  }));
  return { version: EXCHANGE_VERSION, unit, workouts };
}

/**
 * The stored workouts in the exchange model, oldest first.
 * @param nameOf name of an exercise as files write it
 * @param unit unit the weights are converted to
 */
export function exchangeOf(workouts: Workout[], nameOf: (exerciseId: string) => string, unit: WeightUnit): ExchangeLog {
  return {
    version: EXCHANGE_VERSION,
    unit,
    workouts: [...workouts]
      .sort((first, second) => first.startedAt - second.startedAt)
      .map((workout) => ({
        name: workout.name,
        startedAt: workout.startedAt,
        duration: Math.round(((workout.endedAt ?? workout.startedAt) - workout.startedAt) / 1000),
        notes: workout.notes,
        exercises: workout.exercises.map((entry) => ({
          name: nameOf(entry.exerciseId),
          notes: entry.notes,
          superset: entry.supersetId ?? "",
          restSeconds: entry.restSeconds,
          sets: entry.sets.map((set): ExchangeSet => ({
            type: set.type,
            weight: set.weight === null ? null : fromKg(set.weight, unit),
            reps: set.reps,
            distance: set.distance,
            seconds: set.seconds,
            rpe: set.rpe,
            side: set.side,
            notes: set.notes,
            restSeconds: set.restSeconds ?? null,
            ...Object.fromEntries(CARDIO_FIELDS.map((field) => [field, set[field] ?? null])),
          })),
        })),
      })),
  };
}
