import { EASY_RPE, MAX_RPE_TO_PROGRESS } from "../../../data/progression";
import { repeated, stepped } from "../load";
import type { Rule } from "../types";

/**
 * Effort based: an easy session earns more weight at once, a maximal one is repeated. Everything in
 * between, and sessions without logged effort, fall through to double progression.
 */
export const byEffort: Rule = (context) => {
  const efforts = context.sets.flatMap((set) => (set.rpe === null ? [] : [set.rpe]));
  if (!context.weighted || efforts.length < context.sets.length) {
    return null;
  }
  const hardest = Math.max(...efforts);
  if (hardest > (context.targetRpe ?? MAX_RPE_TO_PROGRESS)) {
    return { ...repeated(context), reason: { kind: "hard" } };
  }
  if (hardest > EASY_RPE) {
    return null;
  }
  return {
    weight: stepped(context, context.exercise.measurement === "assisted" ? -1 : 1),
    reps: context.lowestReps,
    seconds: null,
    reason: { kind: "easy", repsLeft: Math.floor(10 - hardest) },
  };
};
