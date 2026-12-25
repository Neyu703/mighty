import { BREAK_DAYS, COMEBACK_DAYS } from "../../../data/progression";
import { eased, repeated } from "../load";
import type { Rule } from "../types";

/** After a really long break, start lighter. */
export const comeback: Rule = (context) => {
  if (context.daysSince < COMEBACK_DAYS || !context.weighted || context.load === 0) {
    return null;
  }
  return { ...repeated(context), weight: eased(context), reason: { kind: "comeback", days: context.daysSince } };
};

/** After a longer break, repeat before adding anything. */
export const afterBreak: Rule = (context) =>
  context.daysSince < BREAK_DAYS
    ? null
    : { ...repeated(context), reason: { kind: "afterBreak", days: context.daysSince } };
