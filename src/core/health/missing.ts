/** What the calculators still lack for a result, so that exactly this can be asked for. */
import { bodyReport, known, type BodyNumbers } from "./composition";
import { dailyEnergy, type BmrFormula } from "./energy";
import type { Activity } from "../../data/health";

/** A measurement of the body log, or a value of the profile. */
export type Need = "weight" | "neck" | "waist" | "hips" | "heightCm" | "birthYear";

/** Stand-ins to ask whether one value would still be of use once the others are there. */
const SOME_HEIGHT = 170;
const SOME_WEIGHT = 70;

const unknown = (values: [Need, number][]): Need[] => values.filter(([, value]) => !known(value)).map(([need]) => need);

/** Body results. Height and year of birth are not listed: their rows are always shown next to them. */
export function bodyNeeds(body: BodyNumbers): Need[] {
  const needs = unknown([
    ["weight", body.weightKg],
    ["waist", body.waistCm],
    ["hips", body.hipsCm],
  ]);
  // The neck only counts where nothing else leads to a body fat
  const weighed = { ...body, weightKg: body.weightKg || SOME_WEIGHT };
  return !known(body.neckCm) && bodyReport(weighed).bodyFat === null ? [...needs, "neck"] : needs;
}

export function energyNeeds({ heightCm, age, weightKg }: BodyNumbers): Need[] {
  return unknown([
    ["heightCm", heightCm],
    ["birthYear", age],
    ["weight", weightKg],
  ]);
}

/** The weight plan. The year of birth is not needed where the formula gets by with the lean mass. */
export function planNeeds(body: BodyNumbers, activity: Activity, formula: BmrFormula): Need[] {
  const complete = { ...body, heightCm: body.heightCm || SOME_HEIGHT, weightKg: body.weightKg || SOME_WEIGHT };
  const agePointless = dailyEnergy(complete, activity, formula) !== null;
  return energyNeeds(body).filter((need) => need !== "birthYear" || !agePointless);
}
