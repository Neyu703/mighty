/** Training blocks: per week of a programme, how many sets more or less and how close to failure. */
import { BLOCK } from "../data/block";
import { newId } from "./ids";
import type { SetEntry, Template } from "./types";

export interface BlockWeek {
  /** Working sets added to every exercise of the template; negative takes some away. */
  sets: number;
  /** Reps in reserve to aim for. */
  rir: number;
  deload: boolean;
}

export function defaultBlock(weeks: number): BlockWeek[] {
  const hard = weeks >= BLOCK.deloadFrom ? weeks - 1 : weeks;
  return Array.from({ length: weeks }, (_, index) => {
    if (index >= hard) {
      return { sets: 0, rir: BLOCK.deloadRir, deload: true };
    }
    const progress = hard > 1 ? index / (hard - 1) : 0;
    return {
      sets: Math.min(BLOCK.maxExtraSets, Math.floor(index / BLOCK.weeksPerExtraSet)),
      rir: Math.round(BLOCK.rirFrom + (BLOCK.rirTo - BLOCK.rirFrom) * progress),
      deload: false,
    };
  });
}

/** The block stretched or cut to the length of the programme; weeks it lacks get the default. */
export function fittedBlock(block: readonly BlockWeek[], weeks: number): BlockWeek[] {
  return defaultBlock(weeks).map((standard, index) => block[index] ?? standard);
}

function withSets(sets: SetEntry[], week: BlockWeek): SetEntry[] {
  const working = sets.filter((set) => set.type !== "warmup");
  if (working.length === 0) {
    return sets;
  }
  const wanted = week.deload
    ? Math.ceil(working.length * BLOCK.deloadSetShare)
    : Math.max(1, working.length + week.sets);
  if (wanted >= working.length) {
    const added = Array.from({ length: wanted - working.length }, () => ({ ...working.at(-1)!, id: newId() }));
    return [...sets, ...added];
  }
  const dropped = new Set(working.slice(wanted));
  return sets.filter((set) => !dropped.has(set));
}

/** The template with the number of sets of this week. */
export const blockTemplate = (template: Template, week: BlockWeek): Template => ({
  ...template,
  exercises: template.exercises.map((entry) => ({ ...entry, sets: withSets(entry.sets, week) })),
});
