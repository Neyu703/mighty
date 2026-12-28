import { asPlanned } from "./substitutes";
import type { Template, Workout, WorkoutExercise } from "./types";
import { toTemplate } from "./workout";

/** Workouts from before templates were remembered are matched by name. */
export const isFrom = (workout: Workout, template: Template): boolean =>
  workout.templateId ? workout.templateId === template.id : workout.name === template.name;

/** What makes a routine: which exercises in which order, how they are grouped and what kind of sets. */
function shapeOf(exercises: WorkoutExercise[]): string {
  return JSON.stringify(
    exercises.map((entry) => [
      entry.exerciseId,
      entry.sets.map((set) => [set.type, set.restSeconds ?? entry.restSeconds]),
      // Group ids differ between copies, the position of the first member does not
      entry.supersetId === null ? null : exercises.findIndex((other) => other.supersetId === entry.supersetId),
    ]),
  );
}

/** Whether a finished workout was done differently than its template says. Values do not count. */
export const changedFrom = (template: Template, workout: Workout): boolean =>
  shapeOf(template.exercises) !== shapeOf(asPlanned(template, workout));

/** The template with the exercises as they were done; everything else about it stays. */
export const updatedFrom = (template: Template, workout: Workout): Template => ({
  ...template,
  exercises: toTemplate({ ...workout, exercises: asPlanned(template, workout) }).exercises,
});
