export interface IntervalPlan {
  /** Seconds. */
  work: number;
  /** Seconds between rounds; 0 for none. */
  rest: number;
  rounds: number;
}

export const INTERVAL_PRESETS = {
  emom: { work: 60, rest: 0, rounds: 10 },
  tabata: { work: 20, rest: 10, rounds: 8 },
  amrap: { work: 600, rest: 0, rounds: 1 },
} satisfies Record<string, IntervalPlan>;

export type IntervalPresetId = keyof typeof INTERVAL_PRESETS;

/** Seconds to get into position before the first round. */
export const READY_SECONDS = 5;
export const SHORTEST_WORK = 5;
export const MOST_ROUNDS = 99;
