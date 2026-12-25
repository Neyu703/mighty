import { fileName } from "./exerciseNames";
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

/** Minute precision, because some formats drop the seconds. */
const workoutKey = (startedAt: number, name: string): string => `${Math.floor(startedAt / 60_000)}|${name}`;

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

/** Keys every entry by exercise and how often that exercise came before it. */
function byOccurrence(entries: WorkoutExercise[]): [string, WorkoutExercise][] {
  const seen = new Map<string, number>();
  return entries.map((entry) => {
    const count = seen.get(entry.exerciseId) ?? 0;
    seen.set(entry.exerciseId, count + 1);
    return [`${entry.exerciseId}|${count}`, entry];
  });
}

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
    return {
      ...entry,
      notes: fill(entry.notes, match?.notes ?? ""),
      restSeconds: fill(entry.restSeconds, match?.restSeconds ?? null),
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
  const byName = new Map(known.map((exercise) => [fileName(exercise).toLowerCase(), exercise]));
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
    const entries = runsBy(sets, (set) => set.exercise.toLowerCase()).map((own): WorkoutExercise => {
      const exercise = byName.get(own[0]!.exercise.toLowerCase())!;
      const superset = own[0]!.superset;
      if (superset !== "" && !supersets.has(superset)) {
        supersets.set(superset, newId());
      }
      const rest = own.find((set) => set.rest)?.rest ?? null;
      return {
        id: newId(),
        exerciseId: exercise.id,
        notes: own.find((set) => set.exerciseNotes !== "")?.exerciseNotes ?? "",
        supersetId: supersets.get(superset) ?? null,
        restSeconds: rest,
        sets: own.map((raw) => ({
          ...toSetEntry(raw, exercise.measurement, unit),
          ...(raw.rest && raw.rest !== rest && { restSeconds: raw.rest }),
        })),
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
