import { MEASUREMENTS, type Measurement } from "../data/measurements";
import { movedWeight } from "./body";
import type { SetEntry, Workout } from "./types";
import { workingSetsOf } from "./workingSets";

/** One workout's sets of a single exercise. */
export interface Session {
  workoutId: string;
  workoutName: string;
  startedAt: number;
  sets: SetEntry[];
}

export type RecordKey = "maxWeight" | "best1RM" | "bestSetVolume" | "maxReps" | "maxDistance" | "longestTime";

export interface PersonalRecord {
  key: RecordKey;
  value: number;
  startedAt: number;
}

const RECORDS: Record<Measurement, RecordKey[]> = {
  weightReps: ["maxWeight", "best1RM", "bestSetVolume", "maxReps"],
  weightedBodyweight: ["maxWeight", "maxReps"],
  assisted: ["maxReps"],
  reps: ["maxReps"],
  duration: ["longestTime"],
  weightDuration: ["maxWeight", "longestTime"],
  distanceDuration: ["maxDistance", "longestTime"],
};

/** Warm-ups are no effort, partial reps not the full movement: neither sets a record. */
export const countsForRecords = ({ type }: SetEntry): boolean => type !== "warmup" && type !== "partial";

/** The record a goal for this way of tracking is about. */
export const goalRecordOf = (measurement: Measurement): RecordKey => RECORDS[measurement][0]!;

/** When a working set first got to a value, or null. */
export function firstReached(sessions: Session[], key: RecordKey, value: number): number | null {
  const times = sessions
    .filter((session) => session.sets.some((set) => countsForRecords(set) && RECORD_VALUES[key](set) >= value))
    .map((session) => session.startedAt);
  return times.length > 0 ? Math.min(...times) : null;
}

/** Epley one-rep-max estimate; a single rep counts as the weight itself. */
export function estimate1RM(weight: number, reps: number): number {
  if (reps <= 0) {
    return 0;
  }
  return reps === 1 ? weight : weight * (1 + reps / 30);
}

const RECORD_VALUES: Record<RecordKey, (set: SetEntry) => number> = {
  maxWeight: (set) => set.weight ?? 0,
  best1RM: (set) => estimate1RM(set.weight ?? 0, set.reps ?? 0),
  bestSetVolume: (set) => (set.weight ?? 0) * (set.reps ?? 0),
  maxReps: (set) => set.reps ?? 0,
  maxDistance: (set) => set.distance ?? 0,
  longestTime: (set) => set.seconds ?? 0,
};

/** The history is never changed in place, so it is sorted by exercise once for everything that asks. */
const sessionsIn = new WeakMap<Workout[], Map<string, Session[]>>();

function sessionsByExercise(workouts: Workout[]): Map<string, Session[]> {
  const byExercise = new Map<string, Session[]>();
  for (const workout of [...workouts].sort((first, second) => second.startedAt - first.startedAt)) {
    for (const exerciseId of new Set(workout.exercises.map((entry) => entry.exerciseId))) {
      const sets = workout.exercises.filter((entry) => entry.exerciseId === exerciseId).flatMap((entry) => entry.sets);
      if (sets.length > 0) {
        const sessions = byExercise.get(exerciseId) ?? [];
        sessions.push({ workoutId: workout.id, workoutName: workout.name, startedAt: workout.startedAt, sets });
        byExercise.set(exerciseId, sessions);
      }
    }
  }
  return byExercise;
}

/** All finished sessions of an exercise, newest first. The list is shared: copy it before changing it. */
export function sessionsOf(workouts: Workout[], exerciseId: string): Session[] {
  const known = sessionsIn.get(workouts) ?? sessionsByExercise(workouts);
  sessionsIn.set(workouts, known);
  return known.get(exerciseId) ?? [];
}

/** Best values over all working sets; the date is the first time the value was reached. */
export function recordsOf(sessions: Session[], measurement: Measurement): PersonalRecord[] {
  const oldestFirst = [...sessions].sort((first, second) => first.startedAt - second.startedAt);
  return RECORDS[measurement].flatMap((key) => {
    let best: PersonalRecord | null = null;
    for (const session of oldestFirst) {
      for (const set of session.sets) {
        const value = countsForRecords(set) ? RECORD_VALUES[key](set) : 0;
        if (value > (best?.value ?? 0)) {
          best = { key, value, startedAt: session.startedAt };
        }
      }
    }
    return best ? [best] : [];
  });
}

/**
 * The records a ticked set breaks, by the rules of the records tab. An exercise without finished
 * sessions has no record to break.
 * @param earlier ticked sets of the same exercise that come before it in the running workout
 */
export function brokenRecords(
  set: SetEntry,
  history: Session[],
  earlier: SetEntry[],
  measurement: Measurement,
): RecordKey[] {
  if (!countsForRecords(set)) {
    return [];
  }
  const before = earlier.filter(countsForRecords);
  return recordsOf(history, measurement)
    .filter(({ key, value }) => {
      const valueOf = RECORD_VALUES[key];
      return valueOf(set) > Math.max(value, ...before.map(valueOf));
    })
    .map(({ key }) => key);
}

/**
 * Total weight × reps of the ticked working sets. With a body weight, exercises that move the body
 * count it too.
 */
export function workoutVolume(
  workout: Workout,
  measurementOf: (exerciseId: string) => Measurement,
  bodyKg = 0,
  /** 2 where the logged weight is per hand. */
  factorOf: (exerciseId: string) => number = () => 1,
): number {
  let total = 0;
  for (const entry of workout.exercises) {
    const measurement = measurementOf(entry.exerciseId);
    const { countsVolume, bodyShare } = MEASUREMENTS[measurement];
    if (countsVolume || (bodyKg > 0 && bodyShare !== 0)) {
      for (const set of entry.sets) {
        if (set.done && set.type !== "warmup") {
          const logged = (set.weight ?? 0) * factorOf(entry.exerciseId);
          total += movedWeight(logged, measurement, bodyKg) * (set.reps ?? 0);
        }
      }
    }
  }
  return total;
}

/** Ticked sets that are not warm-ups. */
export const doneSetCount = (workout: Workout): number => workingSetsOf(workout).filter((set) => set.done).length;

/**
 * The sets of the latest earlier session, matched to the current sets by position and set type,
 * so warm-ups do not shift the previous values of the working sets.
 */
export function previousSets(last: Session | undefined, current: SetEntry[]): (SetEntry | null)[] {
  const seen = { warmup: 0, working: 0 };
  const pool = {
    warmup: last?.sets.filter((set) => set.type === "warmup") ?? [],
    working: last?.sets.filter((set) => set.type !== "warmup") ?? [],
  };
  return current.map((set) => {
    const kind = set.type === "warmup" ? "warmup" : "working";
    return pool[kind][seen[kind]++] ?? null;
  });
}

/** What makes a set the best one, most telling first. */
const BEST_BY: Record<Measurement, (set: SetEntry) => [number, number]> = {
  weightReps: (set) => [set.weight ?? 0, set.reps ?? 0],
  weightedBodyweight: (set) => [set.weight ?? 0, set.reps ?? 0],
  // Less help is better
  assisted: (set) => [-(set.weight ?? 0), set.reps ?? 0],
  reps: (set) => [set.reps ?? 0, 0],
  duration: (set) => [set.seconds ?? 0, 0],
  weightDuration: (set) => [set.weight ?? 0, set.seconds ?? 0],
  // The same distance is better in less time; without a distance only the time counts
  distanceDuration: (set) => [set.distance ?? 0, set.distance ? -(set.seconds ?? 0) : (set.seconds ?? 0)],
};

/** The best working set of an exercise in one workout, or null where there is none. */
export function bestSetOf(sets: SetEntry[], measurement: Measurement): SetEntry | null {
  const rank = BEST_BY[measurement];
  return sets.filter(countsForRecords).reduce<SetEntry | null>((best, set) => {
    if (!best) {
      return set;
    }
    const [first, second] = rank(set);
    const [top, next] = rank(best);
    return first > top || (first === top && second > next) ? set : best;
  }, null);
}
