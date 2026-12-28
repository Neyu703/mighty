import type { Workout } from "./types";
import { workingSetsOf } from "./workingSets";

/** A calendar date such as "2026-12-28": the same day in every time zone. */
export type DayKey = string;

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
  const blanks = weekdayOf(month);
  const length = new Date(year, index + 1, 0).getDate();
  return [
    ...Array<null>(blanks).fill(null),
    ...Array.from({ length }, (_, day) => new Date(year, index, day + 1).getTime()),
  ];
}

export const dayStart = (time: number): number => new Date(time).setHours(0, 0, 0, 0);

/** The number of a month, a day or an hour with two digits. */
export const two = (value: number): string => String(value).padStart(2, "0");

/** Also the value of a date input. */
export function dayKey(time: number): DayKey {
  const day = new Date(time);
  return `${day.getFullYear()}-${two(day.getMonth() + 1)}-${two(day.getDate())}`;
}

/** Local midnight, `count` calendar days later. */
export function addDays(time: number, count: number): number {
  const day = new Date(time);
  return new Date(day.getFullYear(), day.getMonth(), day.getDate() + count).getTime();
}

/** 0 is Monday. */
export const weekdayOf = (time: number): number => (new Date(time).getDay() + 6) % 7;

export function timeOf(key: DayKey): number {
  const [year, month, day] = key.split("-").map(Number) as [number, number, number];
  return new Date(year, month - 1, day).getTime();
}

export const isKey = (value: unknown): value is DayKey =>
  typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);

/** How much was done on a day, from little to the most of the time looked at. */
export type DayLevel = 1 | 2 | 3;

/** Training days with their share of the most working sets on one day. */
export function dayLevels(workouts: Workout[]): Map<number, DayLevel> {
  const sets = [...workoutsByDay(workouts)].map(([day, list]) => [day, list.flatMap(workingSetsOf).length] as const);
  const most = Math.max(1, ...sets.map(([, count]) => count));
  return new Map(sets.map(([day, count]) => [day, Math.max(1, Math.ceil((count / most) * 3)) as DayLevel]));
}

/** Workouts by the local day they started on, in the order given. */
export function workoutsByDay(workouts: Workout[]): Map<number, Workout[]> {
  const days = new Map<number, Workout[]>();
  for (const workout of workouts) {
    const day = dayStart(workout.startedAt);
    days.set(day, [...(days.get(day) ?? []), workout]);
  }
  return days;
}
