/** Exercises and muscles an injury puts off limits. Suggestions skip them; adding them by hand stays possible. */
import type { Muscle } from "../data/muscles";
import type { Exercise } from "./types";

export interface Limits {
  excludedExercises: readonly string[];
  excludedMuscles: readonly Muscle[];
}

/**
 * Why an exercise is off limits: flagged itself, or its first excluded main muscle.
 * @returns null when nothing speaks against it
 */
export function limitOf(exercise: Exercise, limits: Limits): "exercise" | Muscle | null {
  if (limits.excludedExercises.includes(exercise.id)) {
    return "exercise";
  }
  return exercise.primary.find((muscle) => limits.excludedMuscles.includes(muscle)) ?? null;
}

export const allowedExercises = (exercises: Exercise[], limits: Limits): Exercise[] =>
  exercises.filter((exercise) => limitOf(exercise, limits) === null);
