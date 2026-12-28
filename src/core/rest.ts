import type { RestTimer } from "./types";
import { formatClock } from "./units";

/** How long a pause counts on after its end; whoever has not trained by then is no longer resting. */
export const OVERTIME_MS = 10 * 60_000;

const startOf = (rest: RestTimer): number => rest.endsAt - rest.totalSeconds * 1000;

/** Whether a pause has begun; making the running one longer or shorter is not a new one. */
export function startsRest(before: RestTimer | null, after: RestTimer | null): boolean {
  return (
    after !== null && (before === null || before.setId !== after.setId || startOf(after) - startOf(before) >= 1000)
  );
}

export interface RestClock {
  /** Seconds to go, with fractions. */
  left: number;
  /** Past its end and counting on. */
  over: boolean;
  /** "1:30" while it runs, "+0:23" afterwards. */
  text: string;
}

export function restClock(rest: RestTimer, now: number): RestClock {
  const left = Math.max(0, (rest.endsAt - now) / 1000);
  const past = Math.floor((now - rest.endsAt) / 1000);
  return { left, over: left === 0, text: past > 0 ? `+${formatClock(past)}` : formatClock(Math.ceil(left)) };
}
