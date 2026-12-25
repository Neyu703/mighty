import type { Equipment } from "./muscles";

/** Smallest loadable weight step per equipment, in the unit the plates and stacks come in. */
export const WEIGHT_STEPS: Record<Equipment, { kg: number; lb: number }> = {
  barbell: { kg: 2.5, lb: 5 },
  dumbbell: { kg: 2, lb: 5 },
  machine: { kg: 5, lb: 10 },
  cable: { kg: 2.5, lb: 5 },
  smith: { kg: 2.5, lb: 5 },
  bodyweight: { kg: 2.5, lb: 5 },
  kettlebell: { kg: 4, lb: 10 },
  ezBar: { kg: 2.5, lb: 5 },
  band: { kg: 2.5, lb: 5 },
  plate: { kg: 2.5, lb: 5 },
  other: { kg: 2.5, lb: 5 },
};

/**
 * Rep ranges for double progression when an exercise sets none of its own. The first band whose
 * "upTo" covers the most reps of the last top sets applies.
 */
export const REP_RANGES: { upTo: number; range: [number, number] }[] = [
  { upTo: 6, range: [5, 8] },
  { upTo: 12, range: [8, 12] },
  { upTo: Number.POSITIVE_INFINITY, range: [12, 20] },
];

/** How weight and reps move on from one session to the next; "off" suggests nothing. */
export const SCHEMES = ["double", "linear", "effort", "off"] as const;
export type Scheme = (typeof SCHEMES)[number];

/** Effort based: up to this RPE (two reps left) the weight goes up right away. */
export const EASY_RPE = 8;

/** A last session this hard does not earn more weight yet. */
export const MAX_RPE_TO_PROGRESS = 9.5;

/** After a longer break the last session is repeated before anything is added. */
export const BREAK_DAYS = 21;

/** After a really long break the load is lowered instead of only repeated. */
export const COMEBACK_DAYS = 56;

/** Share of the last load that a comeback or a lighter week works with. */
export const DELOAD_FACTOR = 0.9;

/** This many sessions at the same load without a single extra rep count as a plateau. */
export const PLATEAU_SESSIONS = 3;

/** Seconds added to a timed set. */
export const SECONDS_STEP = 5;
