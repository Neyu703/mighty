import { WEEKLY_SET_TARGET } from "../data/insights";
import { MUSCLES, type Muscle } from "../data/muscles";
import { defineSection, hidden, toggle } from "./define";

/** Own weekly set range per muscle; a muscle without one uses the recommendation. */
export type SetTargets = Partial<Record<Muscle, [number, number]>>;

const isRange = (value: unknown): value is [number, number] =>
  Array.isArray(value) &&
  value.length === 2 &&
  value.every((sets) => Number.isInteger(sets) && sets >= 0) &&
  value[0] <= value[1];

const parseTargets = (stored: unknown): SetTargets | undefined =>
  typeof stored === "object" && stored !== null
    ? (Object.fromEntries(
        Object.entries(stored).filter(([muscle, range]) => MUSCLES.includes(muscle as Muscle) && isRange(range)),
      ) as SetTargets)
    : undefined;

export const targetOf = (targets: SetTargets, muscle: Muscle): [number, number] => targets[muscle] ?? WEEKLY_SET_TARGET;

/**
 * Changes one end of a muscle's range; the other end moves along if they would cross.
 * No value goes back to the recommendation.
 */
export function withTarget(targets: SetTargets, muscle: Muscle, end: 0 | 1, sets: number | null): SetTargets {
  if (sets === null) {
    const { [muscle]: _removed, ...others } = targets;
    return others;
  }
  const value = Math.round(sets);
  const [low, high] = targetOf(targets, muscle);
  const range: [number, number] = end === 0 ? [value, Math.max(value, high)] : [Math.min(low, value), value];
  return { ...targets, [muscle]: range };
}

export const insights = defineSection(
  "insights",
  { en: "Charts", de: "Diagramme" },
  {
    weekGlance: toggle({ en: "This week on the start screen", de: "Diese Woche auf dem Startbildschirm" }, true),
    setTargets: hidden<SetTargets>({}, parseTargets),
    trendLines: toggle({ en: "Trend lines", de: "Trendlinien" }, true),
  },
);
