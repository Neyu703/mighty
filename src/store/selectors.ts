import { MEASUREMENTS, type Measurement, type SetField } from "../data/measurements";
import type { WeightUnit } from "../core/types";
import type { Target } from "./slices";
import { createSelector } from "@reduxjs/toolkit";
import { CATALOGUE } from "../data/catalogue";
import { entriesOf, valueAt, weighedBy } from "../core/body";
import { inGerman } from "../core/exerciseNames";
import { resolveLanguage } from "../core/language";
import { pausedSince } from "../core/pauses";
import { recordCounts } from "../core/records";
import type { Exercise, Workout } from "../core/types";
import type { RootState } from ".";

const catalogueById = new Map(CATALOGUE.map((exercise) => [exercise.id, exercise]));

/** Catalogue plus own exercises, sorted by name; an own exercise with a built-in id overrides it. */
export const selectExercises = createSelector(
  (state: RootState) => state.exercises,
  (state: RootState) => resolveLanguage(state.settings.language, navigator.language),
  (custom, language): Exercise[] => {
    const all = [...new Map([...catalogueById, ...Object.entries(custom)]).values()];
    const shown = language === "de" ? all.map((item) => inGerman(item, catalogueById.get(item.id)?.name)) : all;
    return shown.sort((first, second) => first.name.localeCompare(second.name, language));
  },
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

/** The workouts that count as "last time": all of them, or those before the finished one being edited. */
export const selectWorkoutsFor = createSelector(
  selectWorkouts,
  (state: RootState, target: Target) => (target === "past" ? state.editor.past?.startedAt : undefined),
  (workouts, before): Workout[] =>
    before === undefined ? workouts : workouts.filter((workout) => workout.startedAt < before),
);

export const selectTemplates = createSelector(
  (state: RootState) => state.templates,
  (templates) => Object.values(templates).sort((first, second) => first.name.localeCompare(second.name)),
);

/** Exercises in the order they were last used, newest first. */
export const selectRecent = createSelector(selectWorkouts, (workouts) => [
  ...new Set(workouts.flatMap((workout) => workout.exercises.map((entry) => entry.exerciseId))),
]);

/** Whether the running workout stands still. */
export const selectPaused = (state: RootState): boolean => pausedSince(state.editor.workout) !== null;

/** The body weight that applied at a moment, or 0 while it is not counted into the volume. */
export const selectBodyKgAt = createSelector(
  (state: RootState) => state.body,
  (state: RootState) => state.settings.countBodyWeight,
  (body, counted) => {
    const weights = counted ? entriesOf(Object.values(body), "weight") : [];
    return (time: number): number => valueAt(weights, time);
  },
);

/** The body weight on a day by the last weigh-in, or null from before the first one. */
export const selectWeighedBy = createSelector(
  (state: RootState) => state.body,
  (body) => {
    const weights = entriesOf(Object.values(body), "weight");
    return (time: number): number | null => weighedBy(weights, time);
  },
);

/** How often the logged weight of an exercise counts into the volume. */
export const selectVolumeFactor = createSelector(
  (state: RootState) => state.settings.perHandExercises,
  (perHand) =>
    (exerciseId: string): number =>
      perHand.includes(exerciseId) ? 2 : 1,
);

/** The weight unit an exercise is logged and shown in. */
export const selectUnitOf = createSelector(
  (state: RootState) => state.settings.exerciseUnits,
  (state: RootState) => state.settings.unit,
  (overrides, unit) =>
    (exerciseId: string | undefined): WeightUnit =>
      (exerciseId === undefined ? undefined : overrides[exerciseId]) ?? unit,
);

/** The inputs of one set: those of the measurement, then what is switched on for the exercise. */
export const selectFieldsOf = createSelector(
  (state: RootState) => state.settings.cardioFields,
  (cardio) =>
    (exerciseId: string, measurement: Measurement): SetField[] => [
      ...MEASUREMENTS[measurement].fields,
      ...(measurement === "distanceDuration" ? (cardio[exerciseId] ?? []) : []),
    ],
);

/** Records per workout for the history cards, worked out once for all of them. */
export const selectRecordCounts = createSelector(
  selectWorkouts,
  selectExerciseMap,
  selectVolumeFactor,
  (workouts, exercises, factorOf) => recordCounts(workouts, (id) => exercises.get(id)?.measurement ?? "reps", factorOf),
);
