/** Energy need, macros and water. Anything missing is 0 and gives null instead of a wrong number. */
import { ACTIVITY_FACTORS, KCAL_PER_KG, type Activity } from "../../data/health";
import { bodyReport, known, type BodyNumbers } from "./composition";

export type BmrFormula = "mifflin" | "harris" | "katch";

/** Resting energy per day after the three common formulas, kcal. */
export function restingEnergy(body: BodyNumbers): Record<BmrFormula, number | null> {
  const { sex, age, weightKg, heightCm } = body;
  const complete = known(age, weightKg, heightCm);
  const male = sex === "male";
  const lean = bodyReport(body).bodyFat?.leanKg ?? 0;
  return {
    mifflin: complete ? 10 * weightKg + 6.25 * heightCm - 5 * age + (male ? 5 : -161) : null,
    harris: complete
      ? male
        ? 13.397 * weightKg + 4.799 * heightCm - 5.677 * age + 88.362
        : 9.247 * weightKg + 3.098 * heightCm - 4.33 * age + 447.593
      : null,
    katch: known(lean) ? 370 + 21.6 * lean : null,
  };
}

/** Daily need with the activity of the week. */
export function dailyEnergy(body: BodyNumbers, activity: Activity, formula: BmrFormula): number | null {
  const resting = restingEnergy(body)[formula];
  return resting === null ? null : resting * ACTIVITY_FACTORS[activity];
}

/** Daily energy that changes the weight by so many kilograms a week. */
export const energyForChange = (maintenance: number, kgPerWeek: number): number =>
  maintenance + (kgPerWeek * KCAL_PER_KG) / 7;

export interface Macros {
  protein: number;
  fat: number;
  carbs: number;
}

/** Grams per day: protein by body weight, fat as a share of the energy, carbohydrates fill the rest. */
export function macrosOf(kcal: number, weightKg: number, proteinPerKg: number, fatShare: number): Macros {
  const protein = weightKg * proteinPerKg;
  const fat = (kcal * fatShare) / 9;
  return { protein, fat, carbs: Math.max(0, kcal - protein * 4 - fat * 9) / 4 };
}

/** Litres a day, 35 ml per kilogram. */
export const waterNeed = (weightKg: number): number => weightKg * 0.035;
