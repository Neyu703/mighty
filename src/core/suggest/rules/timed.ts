import { SECONDS_STEP } from "../../../data/progression";
import { repeated } from "../load";
import type { Rule } from "../types";

/** Timed sets: same load, a little longer. */
export const moreTime: Rule = (context) => {
  if (context.lowestReps > 0) {
    return null;
  }
  const seconds = context.lowestSeconds + SECONDS_STEP;
  return { ...repeated(context), seconds, reason: { kind: "moreTime", seconds } };
};
