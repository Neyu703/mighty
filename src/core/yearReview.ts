import type { Measurement } from "../data/measurements";
import { mondayOf, secondsOf, seriesOf } from "./insights";
import { sessionsOf, workoutVolume } from "./stats";
import type { Workout } from "./types";

const TOP_EXERCISES = 5;
const WEEK_MS = 7 * 86_400_000;

export interface YearReview {
  workouts: number;
  seconds: number;
  sets: number;
  volume: number;
  /** Most weeks in a row with a workout, counted inside the year. */
  streak: number;
  top: { exerciseId: string; workouts: number }[];
  /** Sessions whose estimated 1RM beat everything before them; a first session is no record. */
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

function longestStreak(workouts: Workout[]): number {
  const weeks = [...new Set(workouts.map((workout) => mondayOf(workout.startedAt, 0)))].sort(
    (first, second) => first - second,
  );
  let best = 0;
  let run = 0;
  weeks.forEach((week, index) => {
    // Rounded, because a week with a clock change is an hour longer or shorter
    run = index > 0 && Math.round((week - weeks[index - 1]!) / WEEK_MS) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
  });
  return best;
}

/** Sessions inside a span of time whose estimated 1RM beat everything before them. */
export function newRecords(workouts: Workout[], exerciseId: string, inSpan: (time: number) => boolean): number {
  let best = 0;
  let count = 0;
  for (const { time, value } of seriesOf(sessionsOf(workouts, exerciseId), "best1RM")) {
    if (value > best) {
      count += best > 0 && inSpan(time) ? 1 : 0;
      best = value;
    }
  }
  return count;
}

/** @param year one of `yearsOf(workouts)` */
export function yearReviewOf(
  workouts: Workout[],
  measurementOf: (exerciseId: string) => Measurement,
  year: number,
  bodyKgAt: (time: number) => number = () => 0,
  factorOf?: (exerciseId: string) => number,
): YearReview {
  const inYear = workouts.filter((workout) => yearOf(workout.startedAt) === year);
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
    streak: longestStreak(inYear),
    top: [...exercises]
      .map(([exerciseId, count]) => ({ exerciseId, workouts: count }))
      .sort((first, second) => second.workouts - first.workouts)
      .slice(0, TOP_EXERCISES),
    records: [...exercises.keys()]
      .filter((id) => measurementOf(id) === "weightReps")
      .reduce((total, id) => total + newRecords(workouts, id, (time) => yearOf(time) === year), 0),
    month: volume > 0 ? largest(months) : null,
    weekday: largest(weekdays),
  };
}
