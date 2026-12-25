/**
 * Adds or removes a set according to how a muscle felt the last time it was asked about.
 * Trouble wins over ease: aching joints, then lasting soreness, then too much work take a set away;
 * only a workout that was easy, with nothing sore or aching, adds one.
 */
import type { Feedback } from "../../data/feedback";
import type { Muscle } from "../../data/muscles";
import type { Exercise, Workout, WorkoutExercise } from "../types";

export type VolumeReason = "joints" | "sore" | "tooMuch" | "easy";

export interface VolumeAdvice {
  muscle: Muscle;
  change: 1 | -1;
  reason: VolumeReason;
}

export function adviceFor({ soreness, joints, workload }: Feedback): Omit<VolumeAdvice, "muscle"> | null {
  if (joints === 2) {
    return { change: -1, reason: "joints" };
  }
  if (soreness === 2) {
    return { change: -1, reason: "sore" };
  }
  if (workload === 2) {
    return { change: -1, reason: "tooMuch" };
  }
  return workload === 0 && !joints && !soreness ? { change: 1, reason: "easy" } : null;
}

/** The main muscles of a workout, in the order they are trained. */
export const trainedMuscles = (
  entries: readonly WorkoutExercise[],
  exerciseOf: (id: string) => Exercise | undefined,
): Muscle[] => [...new Set(entries.flatMap((entry) => exerciseOf(entry.exerciseId)?.primary ?? []))];

const working = (entry: Pick<WorkoutExercise, "sets">): number =>
  entry.sets.filter((set) => set.type !== "warmup").length;

interface HintInput {
  entries: readonly WorkoutExercise[];
  /** Position of the exercise asked about. */
  index: number;
  exerciseOf: (id: string) => Exercise | undefined;
  /** Finished workouts, newest first. */
  workouts: readonly Workout[];
}

/**
 * The change to offer on one exercise of the running workout. It is offered once per muscle, on the
 * first exercise that trains it, and only as long as the sets still differ from last time by nothing
 * in the advised direction.
 */
export function volumeHint({ entries, index, exerciseOf, workouts }: HintInput): VolumeAdvice | null {
  const entry = entries[index]!;
  const last = workouts.flatMap((workout) => workout.exercises).find((item) => item.exerciseId === entry.exerciseId);
  if (!last) {
    return null;
  }
  const earlier = trainedMuscles(entries.slice(0, index), exerciseOf);
  for (const muscle of exerciseOf(entry.exerciseId)?.primary ?? []) {
    const feedback = workouts.find((workout) => workout.feedback?.[muscle])?.feedback?.[muscle];
    const advice = feedback && !earlier.includes(muscle) ? adviceFor(feedback) : null;
    if (advice) {
      const difference = working(entry) - working(last);
      const taken = difference * advice.change > 0 || (advice.change < 0 && working(entry) <= 1);
      return taken ? null : { muscle, ...advice };
    }
  }
  return null;
}
