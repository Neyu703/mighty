/** Back-off sets: lighter ones after the top set, whose weight is a share of it and follows it. */
import { atLeast, atMost, type Supply } from "./plates";
import type { SetEntry, WeightUnit } from "./types";
import { fromKg, toKg } from "./units";

export interface BackOffInput {
  sets: readonly SetEntry[];
  /** The weight is a counterweight, so the smallest one is the hardest. */
  assisted: boolean;
  unit: WeightUnit;
  /** Smallest step of the equipment in the chosen unit, used where any multiple exists. */
  step: number;
  loading: Supply | null;
}

/** The weight of the hardest normal set in kilograms, or null while none has one. */
function topWeight(sets: readonly SetEntry[], assisted: boolean): number | null {
  const weights = sets.flatMap(({ type, weight }) => ((type === "normal" || type === "failure") && weight) || []);
  return weights.length === 0 ? null : assisted ? Math.min(...weights) : Math.max(...weights);
}

/**
 * The open back-off sets whose weight no longer fits the top set. Rounded to the lighter side of what can
 * be loaded; sets that are ticked off or have a weight of their own are left alone.
 * @returns the new weights in kilograms by set id
 */
export function backOffWeights({ sets, assisted, unit, step, loading }: BackOffInput): Map<string, number> {
  const top = topWeight(sets, assisted);
  const weights = new Map<string, number>();
  for (const { id, type, done, share, weight } of sets) {
    if (top === null || type !== "backoff" || done || !share) {
      continue;
    }
    const wanted = assisted ? (fromKg(top, unit) * 100) / share : (fromKg(top, unit) * share) / 100;
    const steps = assisted ? Math.ceil(wanted / step - 1e-6) : Math.floor(wanted / step + 1e-6);
    const next = toKg(loading ? (assisted ? atLeast : atMost)(wanted, loading) : steps * step, unit);
    if (next !== weight) {
      weights.set(id, next);
    }
  }
  return weights;
}
