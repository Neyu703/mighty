/** A weight goal at a steady weekly pace. */
import { HEALTHY_BMI, MIN_DAILY_KCAL, WEEKLY_PACES_LB, type Sex, type WeeklyPace } from "../../data/health";
import type { WeightUnit } from "../types";
import { toKg } from "../units";
import { known } from "./composition";
import { energyForChange } from "./energy";

const WEEK_MS = 7 * 86_400_000;

export interface PlanWeek {
  time: number;
  weightKg: number;
  kcal: number;
}

export interface WeightPlan {
  weeks: number;
  points: PlanWeek[];
  /** Some week needs less than the recommended minimum. */
  belowMinimum: boolean;
  underweight: boolean;
}

export interface PlanInput {
  sex: Sex;
  heightCm: number;
  currentKg: number;
  goalKg: number;
  kgPerWeek: number;
  /** Daily need at a given body weight. */
  needAt: (weightKg: number) => number;
  now: number;
}

/** The chosen weekly step in kilograms: in pounds the plan goes by the round number that is shown. */
export const weeklyKg = (stored: string, unit: WeightUnit): number =>
  unit === "kg" ? Number(stored) : toKg(WEEKLY_PACES_LB[stored as WeeklyPace], unit);

export function planWeight({ sex, heightCm, currentKg, goalKg, kgPerWeek, needAt, now }: PlanInput): WeightPlan | null {
  if (!known(heightCm, currentKg, goalKg, kgPerWeek)) {
    return null;
  }
  const direction = Math.sign(goalKg - currentKg);
  // The tolerance keeps float noise such as 10.000000001 from adding a week
  const weeks = Math.max(0, Math.ceil(Math.abs(goalKg - currentKg) / kgPerWeek - 1e-9));
  const points = Array.from({ length: weeks + 1 }, (_, week) => {
    const last = week === weeks;
    const weightKg = last ? goalKg : currentKg + direction * kgPerWeek * week;
    return {
      time: now + week * WEEK_MS,
      weightKg,
      kcal: energyForChange(needAt(weightKg), last ? 0 : direction * kgPerWeek),
    };
  });
  return {
    weeks,
    points,
    belowMinimum: points.some((point) => point.kcal < MIN_DAILY_KCAL[sex]),
    underweight: goalKg / (heightCm / 100) ** 2 < HEALTHY_BMI[0],
  };
}
