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

/** Exercises in the order they were last used, newest first. */
export const selectRecent = createSelector(selectWorkouts, (workouts) => [
  ...new Set(workouts.flatMap((workout) => workout.exercises.map((entry) => entry.exerciseId))),
]);
