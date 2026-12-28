/** Moves everything that hangs on one exercise over to another one, keeping what is needed to undo it. */
import type { CardioField } from "../data/measurements";
import type { Goals } from "../settings/insights";
import type { Exercise, Template, Workout, WorkoutExercise } from "./types";
import type { UnitOverrides } from "./units";

export interface MergeData {
  workouts: Workout[];
  templates: Template[];
  pinnedNotes: Record<string, string>;
  favouriteExercises: string[];
  excludedExercises: string[];
  goals: Goals;
  exerciseUnits: UnitOverrides;
  cardioFields: Record<string, CardioField[]>;
}

export interface Merge {
  /** Only the workouts and templates that change. */
  after: MergeData;
  /** The same ones as they were. */
  before: MergeData;
}

/** Both have to record the same values, or the moved sets would make no sense. */
export const canMerge = (from: Exercise, into: Exercise): boolean =>
  from.id !== into.id && from.measurement === into.measurement;

type Slot = Pick<WorkoutExercise, "exerciseId" | "substitutes" | "standsInFor">;

export const usesExercise = (document: { exercises: Slot[] }, exerciseId: string): boolean =>
  document.exercises.some(
    (entry) =>
      entry.exerciseId === exerciseId || entry.standsInFor === exerciseId || entry.substitutes?.includes(exerciseId),
  );

function moved<Document extends { exercises: Slot[] }>(document: Document, from: string, into: string): Document {
  return {
    ...document,
    exercises: document.exercises.map((entry) => {
      const exerciseId = entry.exerciseId === from ? into : entry.exerciseId;
      return {
        ...entry,
        exerciseId,
        ...(entry.standsInFor === from && { standsInFor: into }),
        ...(entry.substitutes && {
          substitutes: renamed(entry.substitutes, from, into).filter((id) => id !== exerciseId),
        }),
      };
    }),
  };
}

/** The list with one id swapped for another, without doubles; unchanged when the old one is not on it. */
const renamed = (ids: string[], from: string, into: string): string[] =>
  ids.includes(from) ? [...new Set(ids.map((id) => (id === from ? into : id)))] : ids;

/** A pinned note of the target wins; without one it inherits the other. A favourite stays one, as does an off-limits mark, a goal moves like a note. */
export function mergeExercises(data: MergeData, from: string, into: string): Merge {
  const workouts = data.workouts.filter((workout) => usesExercise(workout, from));
  const templates = data.templates.filter((template) => usesExercise(template, from));
  const { [from]: note, ...pinnedNotes } = data.pinnedNotes;
  if (note && !pinnedNotes[into]) {
    pinnedNotes[into] = note;
  }
  const { [from]: goal, ...goals } = data.goals;
  if (goal && !goals[into]) {
    goals[into] = goal;
  }
  const { [from]: unit, ...exerciseUnits } = data.exerciseUnits;
  if (unit && !exerciseUnits[into]) {
    exerciseUnits[into] = unit;
  }
  const { [from]: extras, ...cardioFields } = data.cardioFields;
  if (extras && !cardioFields[into]) {
    cardioFields[into] = extras;
  }
  const { favouriteExercises, excludedExercises } = data;
  return {
    before: {
      workouts,
      templates,
      pinnedNotes: data.pinnedNotes,
      favouriteExercises,
      excludedExercises,
      goals: data.goals,
      exerciseUnits: data.exerciseUnits,
      cardioFields: data.cardioFields,
    },
    after: {
      workouts: workouts.map((workout) => moved(workout, from, into)),
      templates: templates.map((template) => moved(template, from, into)),
      pinnedNotes,
      goals,
      exerciseUnits,
      cardioFields,
      favouriteExercises: renamed(favouriteExercises, from, into),
      excludedExercises: renamed(excludedExercises, from, into),
    },
  };
}
