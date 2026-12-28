/** Days without training for a good reason: they neither break a streak nor leave a planned session missed. */
import { addDays, dayKey, isKey, type DayKey } from "./weekPlan";

export const AWAY_REASONS = ["sick", "injured", "travel"] as const;
export type AwayReason = (typeof AWAY_REASONS)[number];

export interface Away {
  id: string;
  reason: AwayReason;
  /** First and last day, both included. */
  from: DayKey;
  to: DayKey;
}

export const awayOn = (list: readonly Away[], day: number): Away | undefined => {
  const key = dayKey(day);
  return list.find(({ from, to }) => from <= key && key <= to);
};

/** Whether at least one day of the week that starts on `monday` is one of them. */
export function isAwayWeek(list: readonly Away[], monday: number): boolean {
  const first = dayKey(monday);
  const last = dayKey(addDays(monday, 6));
  return list.some(({ from, to }) => from <= last && first <= to);
}

/** Both days filled in, and in order. */
export const isRange = (from: string, to: string): boolean => isKey(from) && isKey(to) && from <= to;

/** Adds an entry or replaces the one with its id; the earliest comes first. */
export const withAway = (list: readonly Away[], entry: Away): Away[] =>
  [...list.filter(({ id }) => id !== entry.id), entry].sort((first, second) => (first.from < second.from ? -1 : 1));

/** @returns undefined for anything that is not a list, unusable entries of one are dropped */
export function parseAway(stored: unknown): Away[] | undefined {
  return Array.isArray(stored)
    ? stored.flatMap((entry: unknown) => {
        const { id, reason, from, to } = (entry ?? {}) as Record<string, unknown>;
        const known = AWAY_REASONS.find((item) => item === reason);
        return typeof id === "string" && known && isRange(String(from), String(to))
          ? [{ id, reason: known, from: String(from), to: String(to) }]
          : [];
      })
    : undefined;
}
