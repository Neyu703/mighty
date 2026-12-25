import { eased, repeated } from "../load";
import type { Rule } from "../types";

/** A planned light week: the last normal session with less weight. */
export const plannedDeload: Rule = (context) => {
  if (!context.deload || !context.weighted || context.load === 0) {
    return null;
  }
  return { ...repeated(context), weight: eased(context), reason: { kind: "deload", weeks: context.deload } };
};
