/** Which exercises a list leads with and which it leaves out. */
import type { Exercise } from "./types";

export const toggledId = (ids: string[], id: string): string[] =>
  ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id];

/** Favourites first, each part in the order it came in. Hidden ones only appear when asked for. */
export function listedExercises(
  exercises: Exercise[],
  favourites: string[],
  hidden: string[],
  withHidden: boolean,
): { favourites: Exercise[]; others: Exercise[] } {
  const visible = withHidden ? exercises : exercises.filter((exercise) => !hidden.includes(exercise.id));
  return {
    favourites: visible.filter((exercise) => favourites.includes(exercise.id)),
    others: visible.filter((exercise) => !favourites.includes(exercise.id)),
  };
}
