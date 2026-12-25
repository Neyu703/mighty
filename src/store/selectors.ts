import { createSelector } from "@reduxjs/toolkit";
import { CATALOGUE } from "../data/catalogue";
import type { Exercise, Workout } from "../core/types";
import type { RootState } from ".";

const catalogueById = new Map(CATALOGUE.map((exercise) => [exercise.id, exercise]));

/** Catalogue plus own exercises, sorted by name; an own exercise with a built-in id overrides it. */
export const selectExercises = createSelector(
  (state: RootState) => state.exercises,
  (custom): Exercise[] =>
    [...new Map([...catalogueById, ...Object.entries(custom)]).values()].sort((first, second) =>
      first.name.localeCompare(second.name),
    ),
);

export const selectExerciseMap = createSelector(
  selectExercises,
  (list) => new Map(list.map((item) => [item.id, item])),
);

/** Finished workouts, newest first. */
export const selectWorkouts = createSelector(
  (state: RootState) => state.history,
  (history): Workout[] => Object.values(history).sort((first, second) => second.startedAt - first.startedAt),
);

export const selectTemplates = createSelector(
  (state: RootState) => state.templates,
  (templates) => Object.values(templates).sort((first, second) => first.name.localeCompare(second.name)),
);

/** How often each exercise appears in the history. */
export const selectUsage = createSelector(selectWorkouts, (workouts) => {
  const usage = new Map<string, number>();
  for (const workout of workouts) {
    for (const entry of workout.exercises) {
      usage.set(entry.exerciseId, (usage.get(entry.exerciseId) ?? 0) + 1);
    }
  }
  return usage;
});
