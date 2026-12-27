/** Which animation shows a built-in exercise. */
import table from "../data/motion.json";

export interface Motion {
  /** Name of the clip in `public/motion-1/clips`, without the sex. */
  clip: string;
  /** Strength of each muscle of the clip, from 0 to 1. */
  shares: number[];
}

const MOTIONS: Partial<Record<string, Motion>> = table;

/** @returns null for exercises without an animation, such as own ones */
export const motionFor = (exerciseId: string): Motion | null => MOTIONS[exerciseId] ?? null;
