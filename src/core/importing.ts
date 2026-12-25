import { fileName } from "./exerciseNames";
import { CARDIO_FIELDS, type Measurement } from "../data/measurements";
import { workoutKey } from "./formats/exchange";
import type { ExchangeExercise, ExchangeLog, ExchangeSet } from "./formats/types";
import { newId } from "./ids";
import { guessMuscles } from "./muscleGuess";
import type { Exercise, SetEntry, WeightUnit, Workout, WorkoutExercise } from "./types";
import { toKg } from "./units";

/** Picks the measurement of an exercise missing from the catalogue from what was logged. */
export function inferMeasurement(
  name: string,
  sets: Pick<ExchangeSet, "weight" | "reps" | "distance" | "seconds">[],
): Measurement {
  const has = (field: "weight" | "reps" | "distance" | "seconds"): boolean => sets.some((set) => (set[field] ?? 0) > 0);
  if (/\(assisted\)/i.test(name)) {
    return "assisted";
  }
  if (has("reps")) {
    return has("weight") ? "weightReps" : "reps";
  }
  if (has("distance")) {
    return "distanceDuration";
  }
  return has("weight") ? "weightDuration" : "duration";
}

export interface ImportPlan {
  /** Workouts not stored yet. */
  added: Workout[];
  /** Stored workouts that gain notes or rest times from the file. */
  completed: Workout[];
  /** Workouts already stored with nothing new. */
  unchanged: number;
  /** Exercises that have to be created. */
  exercises: Exercise[];
  /** Names in the file that match no exercise, before any mapping. */
  unknown: string[];
  unreadable: number;
}

function toSetEntry(raw: ExchangeSet, measurement: Measurement, unit: WeightUnit): SetEntry {
  const positive = (value: number | null): number | null => (value !== null && value > 0 ? value : null);
  const weight = positive(raw.weight);
  return {
    id: newId(),
    type: raw.type,
    weight: weight === null ? (measurement === "weightReps" ? 0 : null) : toKg(weight, unit),
    reps: measurement === "distanceDuration" ? null : positive(raw.reps),
    distance: positive(raw.distance),
    seconds: positive(raw.seconds),
    rpe: positive(raw.rpe),
    side: raw.side,
    notes: raw.notes,
    done: true,
    ...Object.fromEntries(CARDIO_FIELDS.flatMap((field) => (raw[field] ? [[field, raw[field]]] : []))),
    ...(raw.restSeconds && { restSeconds: raw.restSeconds }),
  };
}

/** Keys every entry by exercise and how often that exercise came before it. */
function byOccurrence(entries: WorkoutExercise[]): [string, WorkoutExercise][] {
  const seen = new Map<string, number>();
  return entries.map((entry) => {
    const count = seen.get(entry.exerciseId) ?? 0;
    seen.set(entry.exerciseId, count + 1);
    return [`${entry.exerciseId}|${count}`, entry];
  });
}

const hasValue = (set: SetEntry): boolean =>
  Boolean(set.weight || set.reps || set.distance || set.seconds || set.rpe || set.notes) ||
  CARDIO_FIELDS.some((field) => Boolean(set[field]));

/** Fills empty notes and rest times of a stored workout; returns null when nothing changes. */
function completeDetails(stored: Workout, incoming: Workout): Workout | null {
  let changed = false;
  const fill = <Value extends string | number | null>(current: Value, next: Value): Value => {
    if (current || !next) {
      return current;
    }
    changed = true;
    return next;
  };
  const incomingEntries = new Map(byOccurrence(incoming.exercises));
  const exercises = byOccurrence(stored.exercises).map(([key, entry]) => {
    const match = incomingEntries.get(key);
    // Earlier imports read note rows as sets without a single value; a fuller file clears them out
    const kept = match?.sets.every(hasValue) ? entry.sets.filter(hasValue) : entry.sets;
    changed ||= kept.length < entry.sets.length;
    return {
      ...entry,
      notes: fill(entry.notes, match?.notes ?? ""),
      restSeconds: fill(entry.restSeconds, match?.restSeconds ?? null),
      sets: kept.map((set, index) => ({ ...set, notes: fill(set.notes, match?.sets[index]?.notes ?? "") })),
    };
  });
  const notes = fill(stored.notes, incoming.notes);
  return changed ? { ...stored, notes, exercises } : null;
}

/**
 * Plans an import without changing anything, so it can be shown first.
 * @param log parsed file
 * @param unit unit of the weights in the file
 * @param known catalogue and own exercises
 * @param existing stored workouts; one with the same start and name is not added again
 * @param mapping chosen exercise id per unknown name; unmapped names become new exercises
 */
export function planImport(
  log: ExchangeLog,
  unit: WeightUnit,
  known: Exercise[],
  existing: Workout[],
  mapping: Record<string, string> = {},
): ImportPlan {
  const byId = new Map(known.map((exercise) => [exercise.id, exercise]));
  const byName = new Map(known.map((exercise) => [fileName(exercise).toLowerCase(), exercise]));
  const exercises: Exercise[] = [];
  const unknown: string[] = [];
  const logged = new Map<string, ExchangeExercise[]>();
  for (const entry of log.workouts.flatMap((workout) => workout.exercises)) {
    const key = entry.name.toLowerCase();
    logged.set(key, [...(logged.get(key) ?? []), entry]);
  }
  for (const [key, entries] of logged) {
    if (byName.has(key)) {
      continue;
    }
    const name = entries[0]!.name;
    unknown.push(name);
    const chosen = byId.get(mapping[name] ?? "");
    const sets = entries.flatMap((entry) => entry.sets);
    const exercise = chosen ?? {
      id: newId(),
      name,
      equipment: "other" as const,
      measurement: inferMeasurement(name, sets),
      unilateral: false,
      ...guessMuscles(name),
    };
    byName.set(key, exercise);
    if (!chosen) {
      exercises.push(exercise);
    }
  }
  const stored = new Map(existing.map((workout) => [workoutKey(workout.startedAt, workout.name), workout]));
  const plan: ImportPlan = { added: [], completed: [], unchanged: 0, exercises, unknown, unreadable: 0 };
  for (const source of log.workouts) {
    if (Number.isNaN(source.startedAt)) {
      plan.unreadable++;
      continue;
    }
    const supersets = new Map<string, string>();
    const entries = source.exercises.map((entry): WorkoutExercise => {
      const exercise = byName.get(entry.name.toLowerCase())!;
      if (entry.superset !== "" && !supersets.has(entry.superset)) {
        supersets.set(entry.superset, newId());
      }
      return {
        id: newId(),
        exerciseId: exercise.id,
        notes: entry.notes,
        supersetId: supersets.get(entry.superset) ?? null,
        restSeconds: entry.restSeconds,
        sets: entry.sets.map((set) => toSetEntry(set, exercise.measurement, unit)),
      };
    });
    const workout: Workout = {
      id: newId(),
      name: source.name,
      startedAt: source.startedAt,
      endedAt: source.startedAt + source.duration * 1000,
      notes: source.notes,
      exercises: entries,
    };
    const match = stored.get(workoutKey(workout.startedAt, workout.name));
    const completed = match && completeDetails(match, workout);
    if (!match) {
      plan.added.push(workout);
    } else if (completed) {
      plan.completed.push(completed);
    } else {
      plan.unchanged++;
    }
  }
  // An exercise is only created when a workout that gets stored uses it
  const used = new Set(
    [...plan.added, ...plan.completed].flatMap((workout) => workout.exercises.map((entry) => entry.exerciseId)),
  );
  plan.exercises = exercises.filter((exercise) => used.has(exercise.id));
  return plan;
}
