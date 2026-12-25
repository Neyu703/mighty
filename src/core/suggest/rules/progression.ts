import { MAX_RPE_TO_PROGRESS } from "../../../data/progression";
import { repeated, stepped } from "../load";
import type { Rule, RuleContext } from "../types";

/** Every top set reached the top of the range and none of them was a maximal effort. */
export function earnedMore({ sets, lowestReps, range, targetRpe = MAX_RPE_TO_PROGRESS }: RuleContext): boolean {
  return lowestReps >= range[1] && Math.max(...sets.map((set) => set.rpe ?? 0)) <= targetRpe;
}

/** Double progression, second half: take the next loadable step and start at the bottom again. */
export const moreWeight: Rule = (context) => {
  if (!context.weighted || !earnedMore(context)) {
    return null;
  }
  const assisted = context.exercise.measurement === "assisted";
  return {
    weight: stepped(context, assisted ? -1 : 1),
    reps: context.range[0],
    seconds: null,
    reason: {
      kind: assisted ? "lessAssistance" : "moreWeight",
      sets: context.sets.length,
      reps: context.lowestReps,
    },
  };
};

/** Double progression, first half: keep the weight and add a rep. */
export const moreReps: Rule = (context) => {
  const ceiling = context.weighted ? context.range[1] : Number.POSITIVE_INFINITY;
  const reps = Math.min(context.lowestReps + 1, ceiling);
  return { ...repeated(context), reps, reason: { kind: "moreReps", reps, top: context.weighted ? ceiling : reps } };
};
