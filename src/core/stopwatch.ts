/**
 * Timing of one set. Everything follows from the start timestamp, so a suspended or reloaded page shows
 * the right value again.
 */
export interface Stopwatch {
  entryId: string;
  setId: string;
  /** Epoch milliseconds. */
  startedAt: number;
  /** Seconds to count down from; null counts up. */
  goal: number | null;
}

const elapsed = (watch: Stopwatch, now: number): number => Math.max(0, Math.floor((now - watch.startedAt) / 1000));

/** The seconds that go into the set when the watch is stopped now. */
export function measured(watch: Stopwatch, now: number): number {
  return watch.goal === null ? elapsed(watch, now) : Math.min(watch.goal, elapsed(watch, now));
}

/** The seconds on the display: time taken, or time left of a countdown. */
export function shownSeconds(watch: Stopwatch, now: number): number {
  return watch.goal === null ? elapsed(watch, now) : watch.goal - measured(watch, now);
}

/** Milliseconds until a countdown is over, or null when counting up. */
export function msUntilEnd(watch: Stopwatch, now: number): number | null {
  return watch.goal === null ? null : Math.max(0, watch.startedAt + watch.goal * 1000 - now);
}
