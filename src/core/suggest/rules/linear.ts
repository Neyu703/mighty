import { MAX_RPE_TO_PROGRESS } from "../../../data/progression";
import { repeated, stepped } from "../load";
import type { Rule } from "../types";

/** Linear progression: every top set reached the range, so the next step goes on with the same reps. */
export const linearWeight: Rule = (context) => {
  const { sets, lowestReps, range, weighted, exercise, targetRpe = MAX_RPE_TO_PROGRESS } = context;
  const maximal = Math.max(...sets.map((set) => set.rpe ?? 0)) > targetRpe;
  if (!weighted || lowestReps < range[0] || maximal) {
    return null;
  }
  return {
    weight: stepped(context, exercise.measurement === "assisted" ? -1 : 1),
    reps: lowestReps,
    seconds: null,
    reason: { kind: "linear", reps: lowestReps },
  };
};

/** Otherwise the same weight again until the reps are there. */
export const linearRepeat: Rule = (context) => {
  const [bottom] = context.range;
  return context.weighted
    ? { ...repeated(context), reps: Math.max(bottom, context.lowestReps), reason: { kind: "repeat", reps: bottom } }
    : null;
};
