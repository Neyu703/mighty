import type { Measurement } from "../data/measurements";
import { brokenRecords, sessionsOf, type RecordKey } from "./stats";
import type { Workout } from "./types";

/** The broken records of every ticked set of one exercise in the running workout, by set id. */
export function runningRecords(
  running: Workout,
  history: Workout[],
  exerciseId: string,
  measurement: Measurement,
): Map<string, RecordKey[]> {
  const sessions = sessionsOf(history, exerciseId);
  const done = running.exercises
    .filter((entry) => entry.exerciseId === exerciseId)
    .flatMap((entry) => entry.sets)
    .filter((set) => set.done);
  return new Map(
    done.flatMap((set, position) => {
      const keys = brokenRecords(set, sessions, done.slice(0, position), measurement);
      return keys.length > 0 ? [[set.id, keys]] : [];
    }),
  );
}
