/** Smart suggestions. The screens only use what is exported here. */
import { buildContext } from "./context";
import { afterBreak, comeback } from "./rules/breaks";
import { plannedDeload } from "./rules/deload";
import { byEffort } from "./rules/effort";
import { linearRepeat, linearWeight } from "./rules/linear";
import { plateau } from "./rules/plateau";
import { moreReps, moreWeight } from "./rules/progression";
import { moreTime } from "./rules/timed";
import type { Rule, SuggestInput, Suggestion } from "./types";
import type { Scheme } from "../../data/progression";

export { valuesFor } from "./apply";
export { repRange } from "./context";
export type { Reason, Rule, SuggestInput, Suggestion } from "./types";

const pauses: Rule[] = [comeback, afterBreak, plannedDeload, moreTime];
const double: Rule[] = [...pauses, plateau, moreWeight, moreReps];

/** The rules of each scheme in order of precedence; the first rule with an answer wins. */
export const SCHEME_RULES: Record<Scheme, Rule[]> = {
  double,
  linear: [...pauses, linearWeight, plateau, linearRepeat, moreReps],
  effort: [...pauses, byEffort, ...double],
  off: [],
};

/** @returns null when there is nothing to base a suggestion on */
export function suggest(
  input: SuggestInput,
  rules: Rule[] = SCHEME_RULES[input.scheme ?? "double"],
): Suggestion | null {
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
