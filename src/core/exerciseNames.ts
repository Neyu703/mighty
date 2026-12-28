import type { Exercise } from "./types";

/**
 * Built-in exercises under their German name. One the user renamed keeps that name, so only a name
 * still equal to the built-in English one is replaced.
 */
export function inGerman(exercise: Exercise, builtInName: string | undefined): Exercise {
  return exercise.germanName && exercise.name === builtInName
    ? { ...exercise, name: exercise.germanName, englishName: exercise.name }
    : exercise;
}

/** The name that files use, whatever language is shown. */
export const fileName = (exercise: Exercise): string => exercise.englishName ?? exercise.name;

/** Undoes `inGerman` before an edited exercise is stored. */
export function asStored(exercise: Exercise): Exercise {
  const { englishName, ...stored } = exercise;
  return englishName !== undefined && stored.name === stored.germanName ? { ...stored, name: englishName } : stored;
}
