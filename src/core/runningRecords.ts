import type { Measurement } from "../data/measurements";
import { brokenRecords, sessionsOf, type RecordKey } from "./stats";
import type { SetEntry, Workout } from "./types";

const doneSets = (running: Workout, exerciseId: string): SetEntry[] =>
  running.exercises
    .filter((entry) => entry.exerciseId === exerciseId)
    .flatMap((entry) => entry.sets)
    .filter((set) => set.done);

/** More than this is no longer within reach. */
const REPS_IN_REACH = 3;

/**
 * How many reps more than planned make the next set a record at its weight.
 * @returns 0 if it already is one as planned, null if none is within reach
 */
export function repsToRecord(
  next: SetEntry,
  running: Workout,
  history: Workout[],
  exerciseId: string,
  measurement: Measurement,
): number | null {
  const { reps } = next;
  if (!reps) {
    return null;
  }
  const sessions = sessionsOf(history, exerciseId);
  const done = doneSets(running, exerciseId);
  const more = Array.from({ length: REPS_IN_REACH + 1 }, (_, extra) => extra).find(
    (extra) => brokenRecords({ ...next, reps: reps + extra }, sessions, done, measurement).length > 0,
  );
  return more ?? null;
}

/** The broken records of every ticked set of one exercise in the running workout, by set id. */
export function runningRecords(
  running: Workout,
  history: Workout[],
  exerciseId: string,
  measurement: Measurement,
): Map<string, RecordKey[]> {
  const sessions = sessionsOf(history, exerciseId);
  const done = doneSets(running, exerciseId);
  return new Map(
    done.flatMap((set, position) => {
      const keys = brokenRecords(set, sessions, done.slice(0, position), measurement);
      return keys.length > 0 ? [[set.id, keys]] : [];
    }),
  );
}
