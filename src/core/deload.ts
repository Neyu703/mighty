/** Planned deload weeks: after so many weeks of training in a row, the next one is a light one. */
import { mondayOf } from "./insights";

/**
 * The starts of all weeks up to now that are deload weeks. A week without training is a rest in
 * itself and starts the count again.
 * @param starts when the logged workouts began
 * @param every weeks of training before a deload; 0 plans none
 */
export function deloadWeeks(starts: number[], every: number, now: number): Set<number> {
  const result = new Set<number>();
  if (every <= 0 || starts.length === 0) {
    return result;
  }
  const trained = new Set(starts.map((start) => mondayOf(start, 0)));
  const current = mondayOf(now, 0);
  const first = Math.min(...trained);
  let streak = 0;
  for (let ahead = 0, week = first; week <= current; week = mondayOf(first, -++ahead)) {
    if (streak === every && (trained.has(week) || week === current)) {
      result.add(week);
      streak = 0;
    } else {
      streak = trained.has(week) ? streak + 1 : 0;
    }
  }
  return result;
}
