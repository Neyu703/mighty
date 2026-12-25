import { READY_SECONDS, type IntervalPlan } from "../../data/intervals";
import { MEASUREMENTS, type Measurement, type SetField } from "../../data/measurements";
import type { SetEntry } from "../../core/types";
import { createSet, isLoggable } from "../../core/workout";

export interface Phase {
  kind: "ready" | "work" | "rest" | "done";
  /** The running round, from 1. */
  round: number;
  /** Seconds until the next change. */
  left: number;
  /** Rounds whose work is over. */
  completed: number;
}

/** Where a block stands, derived from the time since its start so a suspended page stays correct. */
export function phaseAt({ work, rest, rounds }: IntervalPlan, elapsed: number): Phase {
  if (elapsed < READY_SECONDS) {
    return { kind: "ready", round: 1, left: READY_SECONDS - elapsed, completed: 0 };
  }
  const time = elapsed - READY_SECONDS;
  const cycle = work + rest;
  // No rest after the last round
  if (time >= rounds * cycle - rest) {
    return { kind: "done", round: rounds, left: 0, completed: rounds };
  }
  const index = Math.floor(time / cycle);
  const into = time - index * cycle;
  return into < work
    ? { kind: "work", round: index + 1, left: work - into, completed: index }
    : { kind: "rest", round: index + 1, left: cycle - into, completed: index + 1 };
}

/**
 * One set per finished round, with the values of the last set and the work time where the exercise
 * logs time. Sets that are still missing a value stay open.
 */
export function intervalSets(
  sets: SetEntry[],
  measurement: Measurement,
  work: number,
  completed: number,
  now: number,
): SetEntry[] {
  const last = sets.at(-1);
  const timed = (MEASUREMENTS[measurement].fields as SetField[]).includes("seconds");
  return Array.from({ length: completed }, () => {
    const set = createSet({ ...last, type: "normal", rpe: null, ...(timed && { seconds: work }) });
    return isLoggable(set, measurement) ? { ...set, done: true, doneAt: now } : set;
  });
}
