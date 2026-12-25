import type { METRICS, MetricKey } from "../data/insights";
import { formatClock, fromKg } from "../core/units";
import { useFormat } from "../i18n";
import { useAppSelector } from "../store";

type MetricUnit = (typeof METRICS)[MetricKey]["unit"];

/** Writes stored values (kilograms, metres, seconds) in the chosen unit and language. */
export function useValueText() {
  const format = useFormat();
  const unit = useAppSelector((state) => state.settings.unit);
  const writers: Record<MetricUnit, (value: number) => string> = {
    weight: (value) => `${format.number(fromKg(value, unit), 1)} ${unit}`,
    count: (value) => format.number(value, 1),
    clock: formatClock,
    distance: (value) => `${format.number(value / 1000)} km`,
    pace: (value) => `${formatClock(value)} /km`,
  };
  return (value: number, kind: MetricUnit) => writers[kind](value);
}
