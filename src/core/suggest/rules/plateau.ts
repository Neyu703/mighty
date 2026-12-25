import { PLATEAU_SESSIONS } from "../../../data/progression";
import { topSets } from "../context";
import { eased, repeated } from "../load";
import type { Rule, TopSets } from "../types";
import { earnedMore } from "./progression";

const totalReps = ({ sets }: TopSets) => sets.reduce((total, set) => total + set.reps!, 0);

/** Stuck at one load for several sessions: a lighter round to build up again. */
export const plateau: Rule = (context) => {
  const { exercise, history, load } = context;
  if (!context.weighted || load === 0 || exercise.measurement === "assisted" || earnedMore(context)) {
    return null;
  }
  const recent = history.slice(0, PLATEAU_SESSIONS).map((session) => topSets(exercise, session));
  const oldest = recent[PLATEAU_SESSIONS - 1];
  if (!oldest || !recent.every((top) => top?.load === load && totalReps(top) <= totalReps(oldest))) {
    return null;
  }
  return {
    ...repeated(context),
    weight: eased(context),
    reps: Math.max(context.lowestReps, context.range[0]),
    reason: { kind: "plateau", sessions: PLATEAU_SESSIONS },
  };
};
