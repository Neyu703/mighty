import type { Workout } from "./types";

/** Local midnight of the first day of the month, `offset` months away from the given moment. */
export function monthStart(time: number, offset = 0): number {
  const day = new Date(time);
  return new Date(day.getFullYear(), day.getMonth() + offset, 1).getTime();
}

/**
 * The days of a month as they fill a grid with weeks starting on Monday; null is a blank cell before
 * the first. Built from calendar dates, so a clock change never shifts or doubles a day.
 */
export function monthCells(month: number): (number | null)[] {
  const first = new Date(month);
  const year = first.getFullYear();
  const index = first.getMonth();
  const blanks = (first.getDay() + 6) % 7;
  const length = new Date(year, index + 1, 0).getDate();
  return [
    ...Array<null>(blanks).fill(null),
    ...Array.from({ length }, (_, day) => new Date(year, index, day + 1).getTime()),
  ];
}

export const dayStart = (time: number): number => new Date(time).setHours(0, 0, 0, 0);

/** Workouts by the local day they started on, in the order given. */
export function workoutsByDay(workouts: Workout[]): Map<number, Workout[]> {
  const days = new Map<number, Workout[]>();
  for (const workout of workouts) {
    const day = dayStart(workout.startedAt);
    days.set(day, [...(days.get(day) ?? []), workout]);
  }
  return days;
}
