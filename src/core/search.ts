import type { Workout } from "./types";

export interface WorkoutMatch {
  workout: Workout;
  /** Notes containing the search text; empty when only a name matched. */
  notes: string[];
}

/** Looks through workout and exercise names and every note. A blank query keeps everything. */
export function searchWorkouts(
  workouts: Workout[],
  query: string,
  nameOf: (exerciseId: string) => string,
): WorkoutMatch[] {
  const needle = query.trim().toLowerCase();
  if (!needle) {
    return workouts.map((workout) => ({ workout, notes: [] }));
  }
  const contains = (text: string) => text.toLowerCase().includes(needle);
  return workouts.flatMap((workout) => {
    const notes = [
      workout.notes,
      ...workout.exercises.flatMap((entry) => [entry.notes, ...entry.sets.map((set) => set.notes)]),
    ].filter(contains);
    const named = [
      workout.name,
      ...(workout.rating?.tags ?? []),
      ...workout.exercises.map((entry) => nameOf(entry.exerciseId)),
    ].some(contains);
    return named || notes.length > 0 ? [{ workout, notes: [...new Set(notes)] }] : [];
  });
}
