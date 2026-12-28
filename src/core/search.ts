import { SLANG } from "../data/exerciseSlang";
import { searchLenient, textMatcher } from "../shared/search";
import type { Workout } from "./types";

export interface WorkoutMatch {
  workout: Workout;
  /** Notes containing the search text; empty when only a name matched. */
  notes: string[];
}

/**
 * Looks through workout and exercise names and every note. A blank query keeps everything. If the query appears
 * nowhere as typed, its words may be misspelt, short forms, and spread over a workout.
 */
export function searchWorkouts(
  workouts: Workout[],
  query: string,
  nameOf: (exerciseId: string) => string,
): WorkoutMatch[] {
  if (!query.trim()) {
    return workouts.map((workout) => ({ workout, notes: [] }));
  }
  const search = (parts: ((text: string) => boolean)[]): WorkoutMatch[] =>
    workouts.flatMap((workout) => {
      const notes = [
        workout.notes,
        ...workout.exercises.flatMap((entry) => [entry.notes, ...entry.sets.map((set) => set.notes)]),
      ];
      const names = [
        workout.name,
        ...(workout.rating?.tags ?? []),
        ...workout.exercises.map((entry) => nameOf(entry.exerciseId)),
      ];
      const texts = [...names, ...notes];
      return parts.every((contains) => texts.some(contains))
        ? [{ workout, notes: [...new Set(notes.filter((note) => parts.some((contains) => contains(note))))] }]
        : [];
    });
  const lenient = (word: string) => {
    const close = textMatcher(word, true);
    const meant = SLANG[word.toLowerCase()];
    const written = meant === undefined ? undefined : textMatcher(meant, false);
    return (text: string) => close(text) || (written?.(text) ?? false);
  };
  return searchLenient((typos) => search(typos ? query.trim().split(/\s+/).map(lenient) : [textMatcher(query, false)]));
}
