/** Where a lift stands among competition lifters of the same sex and body weight. */
import type { Sex } from "../data/health";
import { MAX_ESTIMATE_REPS, type Lift, type StrengthGroup, type StrengthTable } from "../data/strength";
import { countsForRecords, estimate1RM, type Session } from "./stats";

export interface Standing {
  /** Share of lifters below, in whole percent; 0 means under the lowest percentile of the table. */
  percent: number;
  /** At or above the highest percentile of the table. */
  top: boolean;
}

/** The best estimated one-rep max in kg over all sets that allow a fair estimate, or 0. */
export function bestEstimate(sessions: Session[]): number {
  let best = 0;
  for (const session of sessions) {
    for (const set of session.sets) {
      const reps = set.reps ?? 0;
      if (countsForRecords(set) && reps <= MAX_ESTIMATE_REPS) {
        best = Math.max(best, estimate1RM(set.weight ?? 0, reps));
      }
    }
  }
  return best;
}

/** The one-rep max at each percentile for a body weight, interpolated between the neighbouring groups. */
export function curveAt(groups: StrengthGroup[], lift: Lift, bodyKg: number): number[] {
  const upper = groups.findIndex((group) => group.bodyKg >= bodyKg);
  if (upper <= 0) {
    return groups.at(upper)![lift];
  }
  const [low, high] = [groups[upper - 1]!, groups[upper]!];
  const share = (bodyKg - low.bodyKg) / (high.bodyKg - low.bodyKg);
  return low[lift].map((value, index) => value + share * (high[lift][index]! - value));
}

export function standingOf(
  table: StrengthTable,
  person: { sex: Sex; bodyKg: number },
  lift: Lift,
  oneRepMax: number,
): Standing {
  const curve = curveAt(table.groups[person.sex], lift, person.bodyKg);
  const { percentiles } = table;
  const index = curve.findLastIndex((value) => value <= oneRepMax);
  if (index < 0) {
    return { percent: 0, top: false };
  }
  if (index === curve.length - 1) {
    return { percent: percentiles[index]!, top: true };
  }
  const share = (oneRepMax - curve[index]!) / (curve[index + 1]! - curve[index]!);
  const percent = percentiles[index]! + share * (percentiles[index + 1]! - percentiles[index]!);
  return { percent: Math.floor(percent), top: false };
}
