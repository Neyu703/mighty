import type { EntryTargets } from "./types";

/** The rep range of a targets; a single end stands for both. */
export function repTarget({ minReps, maxReps }: EntryTargets): [number, number] | null {
  const low = minReps ?? maxReps;
  const high = maxReps ?? minReps;
  return low && high ? [Math.min(low, high), Math.max(low, high)] : null;
}

/** Short form of a range, such as "8–12", or "5" when both ends are the same. */
export const rangeText = ([low, high]: [number, number]): string => (low === high ? String(low) : `${low}–${high}`);
