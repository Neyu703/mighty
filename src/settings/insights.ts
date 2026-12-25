import { WEEKLY_SET_TARGET } from "../data/insights";
import { MUSCLES, type Muscle } from "../data/muscles";
import { choice, defineSection, hidden, toggle } from "./define";

const GOAL_DAYS = ["1", "2", "3", "4", "5", "6", "7"] as const;

const goalChoices = Object.fromEntries([
  ["0", { en: "Off", de: "Aus" }],
  ...GOAL_DAYS.map((days) => [days, { en: days, de: days }]),
]) as Record<"0" | (typeof GOAL_DAYS)[number], { en: string; de: string }>;

/** Own weekly set range per muscle; a muscle without one uses the recommendation. */
export type SetTargets = Partial<Record<Muscle, [number, number]>>;

/** A value to get to on one exercise, in stored units (kilograms, metres, seconds, reps). */
export interface Goal {
  value: number;
  due: number | null;
}

export type Goals = Record<string, Goal>;

const isGoal = (goal: unknown): goal is Goal => {
  const { value, due } = (goal ?? {}) as Partial<Goal>;
  return typeof value === "number" && value > 0 && (due === null || typeof due === "number");
};

const parseGoals = (stored: unknown): Goals | undefined =>
  typeof stored === "object" && stored !== null
    ? Object.fromEntries(Object.entries(stored).filter((entry): entry is [string, Goal] => isGoal(entry[1])))
    : undefined;

/** No goal removes it. */
export function withGoal(goals: Goals, exerciseId: string, goal: Goal | null): Goals {
  const { [exerciseId]: _removed, ...others } = goals;
  return goal && goal.value > 0 ? { ...others, [exerciseId]: goal } : others;
}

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
    weeklyGoal: choice({ en: "Workouts per week goal", de: "Wochenziel (Trainings)" }, "3", goalChoices),
    setTargets: hidden<SetTargets>({}, parseTargets),
    goals: hidden<Goals>({}, parseGoals),
    trendLines: toggle({ en: "Trend lines", de: "Trendlinien" }, true),
  },
);
