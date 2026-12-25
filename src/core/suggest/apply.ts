import type { SetEntry } from "../types";
import type { Suggestion } from "./types";

/** Reasons after which last time's better sets are a floor. */
const BUILDS_UP: Suggestion["reason"]["kind"][] = [
  "moreWeight",
  "lessAssistance",
  "moreReps",
  "moreTime",
  "linear",
  "repeat",
  "easy",
];

/**
 * The values to write into one set.
 * @param before the matching set of the last session
 */
export function valuesFor(suggestion: Suggestion, before: SetEntry | null | undefined): Partial<SetEntry> {
  const { weight, reps, seconds, reason } = suggestion;
  const keeps = BUILDS_UP.includes(reason.kind) && (weight === null || before?.weight === weight);
  const atLeast = (target: number, last: number | null | undefined) => (keeps ? Math.max(target, last ?? 0) : target);
  return {
    ...(weight === null ? {} : { weight }),
    ...(reps === null ? {} : { reps: atLeast(reps, before?.reps) }),
    ...(seconds === null ? {} : { seconds: atLeast(seconds, before?.seconds) }),
  };
}
