/** Interruptions of a workout, which count neither as training nor as rest. */
import type { Workout } from "./types";

/** Since when a running workout is paused, or null. */
export function pausedSince(workout: Workout | null): number | null {
  const last = workout?.pauses?.at(-1);
  return last && last.to === null ? last.from : null;
}

/** Milliseconds between two moments in which the workout was paused. */
export const pausedMs = (workout: Workout, from: number, to: number): number =>
  (workout.pauses ?? []).reduce(
    (sum, pause) => sum + Math.max(0, Math.min(pause.to ?? to, to) - Math.max(pause.from, from)),
    0,
  );

/** Milliseconds of training from the start up to a moment. */
export const trainedMs = (workout: Workout, until: number): number =>
  Math.max(0, until - workout.startedAt - pausedMs(workout, workout.startedAt, until));
