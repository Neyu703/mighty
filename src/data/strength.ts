/** How strong competition lifters are; the table is written by tools/build_strength.py. */
import type { Sex } from "./health";
import table from "./strength.json";

export type Lift = "squat" | "bench" | "deadlift";

/** One body weight group: per lift the one-rep max in kg at each of the percentiles. */
export type StrengthGroup = { bodyKg: number; lifters: number } & Record<Lift, number[]>;

export interface StrengthTable {
  source: string;
  date: string;
  percentiles: number[];
  groups: Record<Sex, StrengthGroup[]>;
}

export const STRENGTH: StrengthTable = table;

/** The built-in exercises that are one of the competition lifts. */
export const COMPETITION_LIFTS: Partial<Record<string, Lift>> = {
  "squat-barbell": "squat",
  "bench-press-barbell": "bench",
  "deadlift-barbell": "deadlift",
  "sumo-deadlift-barbell": "deadlift",
};

/** Above this many reps the one-rep max estimate says too little. */
export const MAX_ESTIMATE_REPS = 10;
