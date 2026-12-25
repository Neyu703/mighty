/** Smart suggestions. The screens only use what is exported here. */
import { buildContext } from "./context";
import { afterBreak, comeback } from "./rules/breaks";
import { plannedDeload } from "./rules/deload";
import { plateau } from "./rules/plateau";
import { moreReps, moreWeight } from "./rules/progression";
import { moreTime } from "./rules/timed";
import type { Rule, SuggestInput, Suggestion } from "./types";

export { valuesFor } from "./apply";
export { repRange } from "./context";
export type { Reason, Rule, SuggestInput, Suggestion } from "./types";

/** In order of precedence; the first rule with an answer wins. */
export const RULES: Rule[] = [comeback, afterBreak, plannedDeload, moreTime, plateau, moreWeight, moreReps];

/** @returns null when there is nothing to base a suggestion on */
export function suggest(input: SuggestInput, rules: Rule[] = RULES): Suggestion | null {
  const context = buildContext(input);
  if (!context) {
    return null;
  }
  for (const rule of rules) {
    const suggestion = rule(context);
    if (suggestion) {
      return suggestion;
    }
  }
  return null;
}
