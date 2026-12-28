/** Warm-up sets leading up to a working weight. */
import { WARMUP_STEPS } from "../data/warmup";
import { atMost, type Supply } from "./plates";
import type { WeightUnit } from "./types";
import { fromKg, toKg } from "./units";

export interface WarmupSet {
  /** Kilograms. */
  weight: number;
  reps: number;
}

export interface WarmupInput {
  /** The working weight in kilograms. */
  working: number;
  unit: WeightUnit;
  /** Smallest step of the equipment in the chosen unit, used where any multiple exists. */
  step: number;
  loading: Supply | null;
  /** Own values per step id; missing ones use the defaults. */
  percents?: Partial<Record<string, number>>;
  reps?: Partial<Record<string, number>>;
  /** Ids of steps that are switched off. */
  off?: string[];
}

/**
 * Rounds every step down to what can be put on. Steps that reach the working weight, or repeat the
 * weight of the step before, are left out.
 */
export function warmupSets({ working, unit, step, loading, percents, reps, off }: WarmupInput): WarmupSet[] {
  const target = fromKg(working, unit);
  const result: WarmupSet[] = [];
  let previous = 0;
  for (const rule of WARMUP_STEPS.filter((item) => !off?.includes(item.id))) {
    const wanted = (target * (percents?.[rule.id] ?? rule.percent)) / 100;
    const weight = loading ? atMost(wanted, loading) : Math.floor(wanted / step + 1e-6) * step;
    if (weight > previous && weight < target) {
      result.push({ weight: toKg(weight, unit), reps: Math.round(reps?.[rule.id] ?? rule.reps) });
      previous = weight;
    }
  }
  return result;
}
