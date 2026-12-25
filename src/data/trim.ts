/** How a workout is shortened when time is tight. */
export const TRIM = {
  /** Minutes offered to choose from. */
  choices: [20, 30, 45, 60],
  /** Time one set without its own duration takes. */
  workSeconds: 45,
  /** The first so many exercises carry the workout; the rest are accessories. */
  mainExercises: 2,
  /** Working sets an exercise keeps when sets are cut. */
  minSets: 2,
};
