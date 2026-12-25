/** Effort is stored as RPE; reps in reserve are only another way to show and enter it. */
export type EffortScale = "rpe" | "rir";

/** The number to show for a stored RPE. */
export const effortValue = (rpe: number, scale: EffortScale): number => (scale === "rir" ? 10 - rpe : rpe);

/** Short form next to a set, such as "@8" or "2 RIR". */
export const effortMark = (rpe: number, scale: EffortScale): string =>
  scale === "rir" ? `${effortValue(rpe, scale)} RIR` : `@${rpe}`;
