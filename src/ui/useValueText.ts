import type { METRICS, MetricKey } from "../data/insights";
import { formatClock, fromKg } from "../core/units";
import { useFormat } from "../i18n";
import { useAppSelector } from "../store";
import { selectUnitOf } from "../store/selectors";

type MetricUnit = (typeof METRICS)[MetricKey]["unit"];

/** Writes stored values (kilograms, metres, seconds) in the chosen unit, or the one of the exercise, and language. */
export function useValueText() {
  const format = useFormat();
  const unitOf = useAppSelector(selectUnitOf);
  const writers: Record<MetricUnit, (value: number, exerciseId?: string) => string> = {
    weight: (value, exerciseId) => `${format.number(fromKg(value, unitOf(exerciseId)), 1)} ${unitOf(exerciseId)}`,
    count: (value) => format.number(value, 1),
    clock: formatClock,
    distance: (value) => `${format.number(value / 1000)} km`,
    pace: (value) => `${formatClock(value)} /km`,
  };
  return (value: number, kind: MetricUnit, exerciseId?: string) => writers[kind](value, exerciseId);
}
