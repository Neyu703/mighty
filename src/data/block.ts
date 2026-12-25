/** The shape of a training block that gets harder week by week and ends lightly. */
export const BLOCK = {
  /** Reps in reserve aimed for in the first and in the last hard week. */
  rirFrom: 3,
  rirTo: 1,
  /** Hard weeks before every exercise gets another set, and how many it can gain. */
  weeksPerExtraSet: 2,
  maxExtraSets: 2,
  /** A block this long ends with a deload week. */
  deloadFrom: 3,
  deloadRir: 4,
  /** Share of the working sets kept in a deload week. */
  deloadSetShare: 0.5,
  /** Weights of a deload week in percent of the template. */
  deloadLoad: 90,
  /** Limits of what can be edited. */
  maxSetChange: 4,
  maxRir: 5,
};
