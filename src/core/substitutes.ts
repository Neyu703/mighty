/** Exercises a template names in advance for the day a machine is taken. */
import { MEASUREMENTS } from "../data/measurements";
import { limitOf, type Limits } from "./limits";
import type { Exercise, SetEntry, Template, Workout, WorkoutExercise } from "./types";
import { createSet } from "./workout";

/**
 * The exercise one tap swaps in, skipping what an injury rules out.
 * @returns null without one, and once a set is ticked: then the machine was free
 */
export function nextSubstitute(
  entry: WorkoutExercise,
  exercises: ReadonlyMap<string, Exercise>,
  limits: Limits,
): Exercise | null {
  if (entry.sets.some((set) => set.done)) {
    return null;
  }
  return (
    entry.substitutes
      ?.flatMap((id) => exercises.get(id) ?? [])
      .find((exercise) => exercise.id !== entry.exerciseId && limitOf(exercise, limits) === null) ?? null
  );
}

/** As many sets per side as there were, whichever of the two exercises is logged per side. */
function fitted(
  sets: SetEntry[],
  perSide: boolean,
): Pick<SetEntry, "type" | "reps" | "seconds" | "restSeconds" | "side">[] {
  if (!perSide) {
    return sets.filter((set) => set.side !== "right").map((set) => ({ ...set, side: null }));
  }
  return sets.flatMap((set) =>
    set.side === null && set.type !== "warmup" ? (["left", "right"] as const).map((side) => ({ ...set, side })) : [set],
  );
}

/**
 * Trains another exercise in the same slot: sets, reps, time, rest and targets stay, loads do not carry
 * over. The exercises left out move to the end of the list, so further taps come back to the first one.
 */
export function substituted(entry: WorkoutExercise, to: Exercise): WorkoutExercise {
  const { standsInFor = entry.exerciseId, ...rest } = entry;
  const order = [entry.exerciseId, ...(entry.substitutes ?? [])];
  const place = order.indexOf(to.id);
  const fields: string[] = MEASUREMENTS[to.measurement].fields;
  return {
    ...rest,
    exerciseId: to.id,
    substitutes: [...order.slice(place + 1), ...order.slice(0, place)],
    ...(standsInFor !== to.id && { standsInFor }),
    sets: fitted(entry.sets, to.unilateral).map(({ type, reps, seconds, restSeconds, side }) =>
      createSet({
        type,
        restSeconds,
        side,
        reps: fields.includes("reps") ? reps : null,
        seconds: fields.includes("seconds") ? seconds : null,
      }),
    ),
  };
}

/** The exercises as the template planned them: a stand-in was a matter of the day, not a new plan. */
export const asPlanned = (template: Template, workout: Workout): WorkoutExercise[] =>
  workout.exercises.map((entry) => {
    const planned =
      entry.standsInFor && template.exercises.find((original) => original.exerciseId === entry.standsInFor);
    return planned ? { ...planned, supersetId: entry.supersetId } : entry;
  });
