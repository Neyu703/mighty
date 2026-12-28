import { DELOAD_FACTOR, WEIGHT_STEPS } from "../../data/progression";
import type { Equipment } from "../../data/muscles";
import { atLeast, atMost, lightest, neighbour, type Supply } from "../plates";
import type { Exercise, SetEntry, WeightUnit } from "../types";
import { fromKg, toKg } from "../units";
import type { RuleContext, Suggestion } from "./types";

const stepOf = ({ exercise, unit, steps }: RuleContext) =>
  steps?.[exercise.equipment] ?? WEIGHT_STEPS[exercise.equipment][unit];

/**
 * One loadable step harder than the last load, in kilograms: more weight, or less counterweight on
 * assisted machines. Null when there is nothing harder.
 */
export function harder(context: RuleContext): number | null {
  const { exercise, unit, load } = context;
  const direction = exercise.measurement === "assisted" ? -1 : 1;
  const step = stepOf(context);
  const { loading } = context;
  if (loading && "weights" in loading) {
    const next = neighbour(fromKg(load, unit), loading, direction);
    return next === null ? null : toKg(next, unit);
  }
  const target = Math.max(0, fromKg(load, unit) + direction * step);
  return toKg(loading && direction > 0 ? atLeast(target, loading) : target, unit);
}

/**
 * An easier load that can actually be loaded: at least one step away from the last one. Assisted
 * machines get more counterweight instead.
 */
export function eased(context: RuleContext): number {
  const { exercise, unit, load } = context;
  const step = stepOf(context);
  const current = fromKg(load, unit);
  const { loading } = context;
  const assisted = exercise.measurement === "assisted";
  if (loading && "weights" in loading) {
    return toKg(assisted ? atLeast(current / DELOAD_FACTOR, loading) : atMost(current * DELOAD_FACTOR, loading), unit);
  }
  if (assisted) {
    const more = Math.ceil(current / DELOAD_FACTOR / step - 1e-6) * step;
    return toKg(Math.max(more, current + step), unit);
  }
  const less = Math.floor((current * DELOAD_FACTOR) / step + 1e-6) * step;
  const target = Math.max(0, Math.min(less, current - step));
  return toKg(loading ? atMost(target, loading) : target, unit);
}

/**
 * Last time's load, eased to what the weights here can make. A load below the empty bar is left alone:
 * rounding would only ever raise it. From a list the lightest one is the best there is.
 */
function loadable({ exercise, load, loading, unit }: RuleContext): number {
  const current = fromKg(load, unit);
  if (!loading || ("bar" in loading && current < loading.bar)) {
    return load;
  }
  const assisted = exercise.measurement === "assisted";
  const possible = assisted ? atLeast(current, loading) : atMost(current, loading);
  return possible === current ? load : toKg(possible, unit);
}

/** Last time's values, at the closest load that is possible. */
export function repeated(context: RuleContext): Omit<Suggestion, "reason"> {
  const timed = context.lowestReps === 0;
  return {
    weight: context.weighted ? loadable(context) : null,
    reps: timed ? null : context.lowestReps,
    seconds: timed ? context.lowestSeconds : null,
  };
}

interface DropInput {
  sets: SetEntry[];
  setId: string;
  /** Share of the set above in percent. */
  percent: number;
  exercise: Exercise;
  unit: WeightUnit;
  steps?: Partial<Record<Equipment, number>>;
  loading?: Supply | null;
}

/**
 * The weight of a set that just became a drop set: a share of the set above, rounded down to what can
 * be loaded, or more counterweight on assisted machines. A weight that was typed in stays; one that
 * only repeats the set above counts as empty.
 * @returns kilograms, or null to leave the set as it is
 */
export function dropWeight({ sets, setId, percent, exercise, unit, steps, loading }: DropInput): number | null {
  const index = sets.findIndex((set) => set.id === setId);
  const set = sets[index];
  const above = sets[index - 1]?.weight;
  if (!set || set.done || !above || percent <= 0 || (set.weight !== null && set.weight !== above)) {
    return null;
  }
  const step = steps?.[exercise.equipment] ?? WEIGHT_STEPS[exercise.equipment][unit];
  const current = fromKg(above, unit);
  if (loading && "weights" in loading) {
    const assisted = exercise.measurement === "assisted";
    const next = assisted ? atLeast((current * 100) / percent, loading) : atMost((current * percent) / 100, loading);
    return (assisted ? next > current : next < current) ? toKg(next, unit) : null;
  }
  if (exercise.measurement === "assisted") {
    return toKg(Math.max(current + step, Math.ceil((current * 100) / percent / step - 1e-6) * step), unit);
  }
  const share = Math.floor((current * percent) / 100 / step + 1e-6) * step;
  const target = loading && share >= loading.bar ? atMost(share, loading) : share;
  // Nothing lighter can be made: below the smallest step, or the empty bar already
  const possible = loading ? Math.max(target, lightest(loading)) : target;
  return possible > 0 && possible < current ? toKg(possible, unit) : null;
}
