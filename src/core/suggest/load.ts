import { DELOAD_FACTOR, WEIGHT_STEPS } from "../../data/progression";
import { atLeast, atMost } from "../plates";
import { fromKg, toKg } from "../units";
import type { RuleContext, Suggestion } from "./types";

const stepOf = ({ exercise, unit, steps }: RuleContext) =>
  steps?.[exercise.equipment] ?? WEIGHT_STEPS[exercise.equipment][unit];

/** One loadable step of the exercise's equipment above or below the last load, in kilograms. */
export function stepped(context: RuleContext, direction: 1 | -1): number {
  const { unit, load } = context;
  const step = stepOf(context);
  const target = Math.max(0, fromKg(load, unit) + direction * step);
  const { loading } = context;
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
  if (exercise.measurement === "assisted") {
    const more = Math.ceil(current / DELOAD_FACTOR / step - 1e-6) * step;
    return toKg(Math.max(more, current + step), unit);
  }
  const less = Math.floor((current * DELOAD_FACTOR) / step + 1e-6) * step;
  const target = Math.max(0, Math.min(less, current - step));
  return toKg(context.loading ? atMost(target, context.loading) : target, unit);
}

/**
 * Last time's load, lowered to what the bar and plates here can make. A load below the empty bar is
 * left alone: rounding would only ever raise it.
 */
function loadable({ load, loading, unit }: RuleContext): number {
  const current = fromKg(load, unit);
  if (!loading || current < loading.bar) {
    return load;
  }
  const possible = atMost(current, loading);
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
