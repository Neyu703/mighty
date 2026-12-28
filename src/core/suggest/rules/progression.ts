import { MAX_RPE_TO_PROGRESS } from "../../../data/progression";
import { harder, repeated } from "../load";
import type { Rule, RuleContext } from "../types";

/** Every top set reached the top of the range and none of them was a maximal effort. */
export function earnedMore({ sets, lowestReps, range, targetRpe = MAX_RPE_TO_PROGRESS }: RuleContext): boolean {
  return lowestReps >= range[1] && Math.max(...sets.map((set) => set.rpe ?? 0)) <= targetRpe;
}

/** Double progression, second half: take the next loadable step and start at the bottom again. */
export const moreWeight: Rule = (context) => {
  const weight = harder(context);
  if (!context.weighted || !earnedMore(context) || weight === null) {
    return null;
  }
  const assisted = context.exercise.measurement === "assisted";
  return {
    weight,
    reps: context.range[0],
    seconds: null,
    reason: {
      kind: assisted ? "lessAssistance" : "moreWeight",
      sets: context.sets.length,
      reps: context.lowestReps,
    },
  };
};

/** Double progression, first half: keep the weight and add a rep, without end when nothing is heavier. */
export const moreReps: Rule = (context) => {
  const heaviest = !context.weighted || harder(context) === null;
  const ceiling = heaviest ? Number.POSITIVE_INFINITY : context.range[1];
  const reps = Math.min(context.lowestReps + 1, ceiling);
  return { ...repeated(context), reps, reason: { kind: "moreReps", reps, top: heaviest ? reps : ceiling } };
};
