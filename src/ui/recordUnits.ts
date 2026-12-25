import type { RecordKey } from "../core/stats";
import type { METRICS, MetricKey } from "../data/insights";

export const RECORD_UNITS: Record<RecordKey, (typeof METRICS)[MetricKey]["unit"]> = {
  maxWeight: "weight",
  best1RM: "weight",
  bestSetVolume: "weight",
  maxReps: "count",
  maxDistance: "distance",
  longestTime: "clock",
};
