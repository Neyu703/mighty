import { ALTERNATIVES_SHOWN, LIKENESS } from "../data/alternatives";
import type { Exercise } from "./types";

const shared = <T>(first: T[], second: T[]) => first.filter((item) => second.includes(item)).length;

/**
 * Replacements that train the same main muscle, closest first. Ties go to the one logged last.
 * @param recent ids of logged exercises, latest first
 */
export function alternativesTo(exercise: Exercise, all: Exercise[], recent: string[]): Exercise[] {
  const score = (other: Exercise) =>
    shared(exercise.primary, other.primary) * LIKENESS.primary +
    shared(exercise.secondary, other.secondary) * LIKENESS.secondary +
    (other.measurement === exercise.measurement ? LIKENESS.measurement : 0);
  const age = (other: Exercise) => (recent.includes(other.id) ? recent.indexOf(other.id) : recent.length);
  return all
    .filter((other) => other.id !== exercise.id && shared(exercise.primary, other.primary) > 0)
    .sort(
      (first, second) =>
        score(second) - score(first) || age(first) - age(second) || first.name.localeCompare(second.name),
    )
    .slice(0, ALTERNATIVES_SHOWN);
}
