/** When a workout that is entered or corrected afterwards took place. */
import { secondsOf } from "./insights";
import type { Workout } from "./types";

export const MAX_MINUTES = 24 * 60;
const MINUTE_MS = 60_000;

/** A workout cannot lie in the future, last less than a minute or more than a day. */
export const isPastTime = (startedAt: number, minutes: number, now: number): boolean =>
  Number.isInteger(minutes) &&
  minutes >= 1 &&
  minutes <= MAX_MINUTES &&
  startedAt > 0 &&
  startedAt + minutes * MINUTE_MS <= now;

/** The minutes are those of training, so pauses are gone afterwards. */
export const withTime = ({ pauses: _over, ...workout }: Workout, startedAt: number, minutes: number): Workout => ({
  ...workout,
  startedAt,
  endedAt: startedAt + minutes * MINUTE_MS,
});

export const minutesOf = (workout: Workout): number => Math.max(1, Math.round(secondsOf(workout) / 60));

/** The local time as a date and time field writes it, "2026-03-09T18:30". */
export function toDateTimeInput(time: number): string {
  const date = new Date(time);
  const two = (value: number) => String(value).padStart(2, "0");
  const day = `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
  return `${day}T${two(date.getHours())}:${two(date.getMinutes())}`;
}

/** @returns NaN for an empty or unfinished field */
export const fromDateTimeInput = (value: string): number => new Date(value).getTime();
