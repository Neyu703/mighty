import type { SetEntry, Workout } from "./types";

/** Every set of a workout that is not a warm-up, ticked or not. */
export const workingSetsOf = (workout: Workout): SetEntry[] =>
  workout.exercises.flatMap((entry) => entry.sets).filter((set) => set.type !== "warmup");
