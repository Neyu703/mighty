import type { Measurement } from "../data/measurements";
import { mondayOf, secondsOf } from "./insights";
import { workoutVolume } from "./stats";
import { recordCounts } from "./records";
import type { Workout } from "./types";
import { addDays } from "./weekPlan";

const TOP_EXERCISES = 5;

export interface YearReview {
  workouts: number;
  seconds: number;
  sets: number;
  volume: number;
  /** Most weeks in a row with a workout, counted inside the year; time off does not end it. */
  streak: number;
  top: { exerciseId: string; workouts: number }[];
  /** Exercises with a new record, added up over the workouts; the same count as on their cards. */
  records: number;
  /** 0 is January; null when nothing was lifted. */
  month: number | null;
  /** 0 is Monday. */
  weekday: number;
}

const yearOf = (time: number): number => new Date(time).getFullYear();

/** Calendar years with at least one workout, newest first. */
export function yearsOf(workouts: Workout[]): number[] {
  return [...new Set(workouts.map((workout) => yearOf(workout.startedAt)))].sort((first, second) => second - first);
}

/** Index of the largest total; the earliest wins a tie. */
function largest(totals: number[]): number {
  return totals.indexOf(Math.max(...totals));
}

function longestStreak(workouts: Workout[], isSkipped: (monday: number) => boolean): number {
  const weeks = [...new Set(workouts.map((workout) => mondayOf(workout.startedAt, 0)))].sort(
    (first, second) => first - second,
  );
  let best = 0;
  let run = 0;
  /** The week that would carry the streak on. */
  let due = weeks[0]!;
  for (const week of weeks) {
    while (due < week && isSkipped(due)) {
      due = addDays(due, 7);
    }
    run = due === week ? run + 1 : 1;
    due = addDays(week, 7);
    best = Math.max(best, run);
  }
  return best;
}

/** @param year one of `yearsOf(workouts)` */
export function yearReviewOf(
  workouts: Workout[],
  measurementOf: (exerciseId: string) => Measurement,
  year: number,
  bodyKgAt: (time: number) => number = () => 0,
  factorOf?: (exerciseId: string) => number,
  isSkipped: (monday: number) => boolean = () => false,
): YearReview {
  const inYear = workouts.filter((workout) => yearOf(workout.startedAt) === year);
  const records = recordCounts(workouts, measurementOf, factorOf);
  const months = Array<number>(12).fill(0);
  const weekdays = Array<number>(7).fill(0);
  const exercises = new Map<string, number>();
  let seconds = 0;
  let sets = 0;
  let volume = 0;
  for (const workout of inYear) {
    const day = new Date(workout.startedAt);
    const lifted = workoutVolume(workout, measurementOf, bodyKgAt(workout.startedAt), factorOf);
    months[day.getMonth()]! += lifted;
    weekdays[(day.getDay() + 6) % 7]! += 1;
    seconds += secondsOf(workout);
    volume += lifted;
    sets += workout.exercises.flatMap((entry) => entry.sets).filter((set) => set.type !== "warmup").length;
    for (const id of new Set(workout.exercises.map((entry) => entry.exerciseId))) {
      exercises.set(id, (exercises.get(id) ?? 0) + 1);
    }
  }
  return {
    workouts: inYear.length,
    seconds,
    sets,
    volume,
    streak: longestStreak(inYear, isSkipped),
    top: [...exercises]
      .map(([exerciseId, count]) => ({ exerciseId, workouts: count }))
      .sort((first, second) => second.workouts - first.workouts)
      .slice(0, TOP_EXERCISES),
    records: inYear.reduce((total, workout) => total + records.get(workout.id)!, 0),
    month: volume > 0 ? largest(months) : null,
    weekday: largest(weekdays),
  };
}
