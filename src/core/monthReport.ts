import type { Measurement } from "../data/measurements";
import type { MuscleUsage } from "../data/muscles";
import { muscleSetsOf, secondsOf, type MuscleSets } from "./insights";
import { workoutVolume } from "./stats";
import type { Workout } from "./types";
import { newRecords } from "./yearReview";

const TOP = 5;

export interface MonthTotals {
  workouts: number;
  seconds: number;
  sets: number;
  volume: number;
}

export interface MonthReport extends MonthTotals {
  /** The calendar month before, with zeroes when nothing was trained in it. */
  before: MonthTotals;
  /** Sessions whose estimated 1RM beat everything before them. */
  records: number;
  exercises: { exerciseId: string; workouts: number }[];
  muscles: MuscleSets[];
}

/** First moment of the month `back` months before the one `time` is in. */
export function monthOf(time: number, back = 0): number {
  const date = new Date(time);
  return new Date(date.getFullYear(), date.getMonth() - back, 1).getTime();
}

/** Months with at least one workout, newest first. */
export function monthsOf(workouts: Workout[]): number[] {
  return [...new Set(workouts.map((workout) => monthOf(workout.startedAt)))].sort((first, second) => second - first);
}

/** @param month as returned by `monthsOf` */
export function monthReportOf(
  workouts: Workout[],
  month: number,
  measurementOf: (exerciseId: string) => Measurement,
  usageOf: (exerciseId: string) => MuscleUsage | undefined,
  bodyKgAt: (time: number) => number = () => 0,
  factorOf?: (exerciseId: string) => number,
): MonthReport {
  const during = (start: number) => workouts.filter((workout) => monthOf(workout.startedAt) === start);
  const totals = (list: Workout[]): MonthTotals => ({
    workouts: list.length,
    seconds: list.reduce((sum, workout) => sum + secondsOf(workout), 0),
    sets: list
      .flatMap((workout) => workout.exercises.flatMap((entry) => entry.sets))
      .filter((set) => set.type !== "warmup").length,
    volume: list.reduce(
      (sum, workout) => sum + workoutVolume(workout, measurementOf, bodyKgAt(workout.startedAt), factorOf),
      0,
    ),
  });
  const inMonth = during(month);
  const counts = new Map<string, number>();
  for (const workout of inMonth) {
    for (const id of new Set(workout.exercises.map((entry) => entry.exerciseId))) {
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
  }
  return {
    ...totals(inMonth),
    before: totals(during(monthOf(month, 1))),
    records: [...counts.keys()]
      .filter((id) => measurementOf(id) === "weightReps")
      .reduce((sum, id) => sum + newRecords(workouts, id, (time) => monthOf(time) === month), 0),
    exercises: [...counts]
      .map(([exerciseId, count]) => ({ exerciseId, workouts: count }))
      .sort((first, second) => second.workouts - first.workouts)
      .slice(0, TOP),
    muscles: muscleSetsOf(inMonth, usageOf, 0).slice(0, TOP),
  };
}
