import type { RestTimer } from "./types";

/** Whether a pause has begun; making the running one longer or shorter is not a new one. */
export function startsRest(before: RestTimer | null, after: RestTimer | null): boolean {
  return after !== null && (before === null || before.setId !== after.setId);
}
