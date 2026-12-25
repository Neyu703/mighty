import type { Measurement } from "../data/measurements";
import type { ParsedFile, RawSet } from "./formats/types";
import { newId } from "./ids";
import { guessMuscles } from "./muscleGuess";
import type { Exercise, SetEntry, WeightUnit, Workout, WorkoutExercise } from "./types";
import { toKg } from "./units";

/** Picks the measurement of an exercise missing from the catalogue from what was logged. */
export function inferMeasurement(
  name: string,
  sets: Pick<RawSet, "weight" | "reps" | "distance" | "seconds">[],
): Measurement {
  const has = (field: "weight" | "reps" | "distance" | "seconds"): boolean => sets.some((set) => set[field] > 0);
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
  /** Stored workouts that gain notes from the file. */
  completed: Workout[];
  /** Workouts already stored with nothing new. */
  unchanged: number;
  /** Exercises that have to be created. */
  exercises: Exercise[];
  /** Names in the file that match no exercise, before any mapping. */
  unknown: string[];
  unreadable: number;
}

const workoutKey = (startedAt: number, name: string): string => `${startedAt}|${name}`;

function toSetEntry(raw: RawSet, measurement: Measurement, unit: WeightUnit): SetEntry {
  const positive = (value: number): number | null => (value > 0 ? value : null);
  const weight = positive(raw.weight);
  return {
    id: newId(),
    type: raw.type,
    weight: weight === null ? (measurement === "weightReps" ? 0 : null) : toKg(weight, unit),
    reps: measurement === "distanceDuration" ? null : positive(raw.reps),
    distance: positive(raw.distance),
    seconds: positive(raw.seconds),
    rpe: raw.rpe !== null && raw.rpe > 0 ? raw.rpe : null,
    side: null,
    notes: raw.notes,
    done: true,
  };
}

function groupBy<Item>(items: Item[], keyOf: (item: Item) => string): Map<string, Item[]> {
  const groups = new Map<string, Item[]>();
  for (const item of items) {
    const key = keyOf(item);
    const group = groups.get(key);
    if (group) {
      group.push(item);
    } else {
      groups.set(key, [item]);
    }
  }
  return groups;
}

/** Fills empty notes of a stored workout from the imported one; returns null when nothing changes. */
function completeNotes(stored: Workout, incoming: Workout): Workout | null {
  let changed = false;
  const fill = (current: string, next: string): string => {
    if (current !== "" || next === "") {
      return current;
    }
    changed = true;
    return next;
  };
  const incomingEntries = new Map(incoming.exercises.map((entry) => [entry.exerciseId, entry]));
  const exercises = stored.exercises.map((entry) => {
    const match = incomingEntries.get(entry.exerciseId);
    return {
      ...entry,
      notes: fill(entry.notes, match?.notes ?? ""),
      sets: entry.sets.map((set, index) => ({ ...set, notes: fill(set.notes, match?.sets[index]?.notes ?? "") })),
    };
  });
  const notes = fill(stored.notes, incoming.notes);
  return changed ? { ...stored, notes, exercises } : null;
}

/**
 * Plans an import without changing anything, so it can be shown first.
 * @param file parsed file
 * @param unit unit of the weights in the file
 * @param known catalogue and own exercises
 * @param existing stored workouts; one with the same start and name is not added again
 * @param mapping chosen exercise id per unknown name; unmapped names become new exercises
 */
export function planImport(
  file: ParsedFile,
  unit: WeightUnit,
  known: Exercise[],
  existing: Workout[],
  mapping: Record<string, string> = {},
): ImportPlan {
  const byId = new Map(known.map((exercise) => [exercise.id, exercise]));
  const byName = new Map(known.map((exercise) => [exercise.name.toLowerCase(), exercise]));
  const exercises: Exercise[] = [];
  const unknown: string[] = [];
  for (const [key, sets] of groupBy(file.sets, (set) => set.exercise.toLowerCase())) {
    if (byName.has(key)) {
      continue;
    }
    const name = sets[0]!.exercise;
    unknown.push(name);
    const chosen = byId.get(mapping[name] ?? "");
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
  for (const sets of groupBy(file.sets, (set) => workoutKey(set.startedAt, set.workout)).values()) {
    const first = sets[0]!;
    if (Number.isNaN(first.startedAt)) {
      plan.unreadable++;
      continue;
    }
    const supersets = new Map<string, string>();
    const entries = [...groupBy(sets, (set) => set.exercise.toLowerCase())].map(([key, own]): WorkoutExercise => {
      const exercise = byName.get(key)!;
      const superset = own[0]!.superset;
      if (superset !== "" && !supersets.has(superset)) {
        supersets.set(superset, newId());
      }
      return {
        id: newId(),
        exerciseId: exercise.id,
        notes: own.find((set) => set.exerciseNotes !== "")?.exerciseNotes ?? "",
        supersetId: supersets.get(superset) ?? null,
        restSeconds: null,
        sets: own.map((raw) => toSetEntry(raw, exercise.measurement, unit)),
      };
    });
    const workout: Workout = {
      id: newId(),
      name: first.workout,
      startedAt: first.startedAt,
      endedAt: first.startedAt + first.duration * 1000,
      notes: sets.find((set) => set.workoutNotes !== "")?.workoutNotes ?? "",
      exercises: entries,
    };
    const match = stored.get(workoutKey(workout.startedAt, workout.name));
    const completed = match && completeNotes(match, workout);
    if (!match) {
      plan.added.push(workout);
    } else if (completed) {
      plan.completed.push(completed);
    } else {
      plan.unchanged++;
    }
  }
  return plan;
}
