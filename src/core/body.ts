import { BODY_METRICS, type BodyKind } from "../data/body";
import type { Sex } from "../data/health";
import type { BodyNumbers } from "./health/composition";
import { MEASUREMENTS, type Measurement } from "../data/measurements";
import { dayStart } from "./calendar";
import type { BodyEntry, LengthUnit, WeightUnit } from "./types";
import { fromCm, fromKg, toCm, toKg } from "./units";

/** The entries of one measurement, oldest first. */
export function entriesOf(entries: BodyEntry[], kind: BodyKind): BodyEntry[] {
  return entries.filter((entry) => entry.kind === kind).sort((first, second) => first.time - second.time);
}

/** The units weights and lengths are shown in, as the settings hold them. */
export interface BodyUnits {
  unit: WeightUnit;
  lengthUnit: LengthUnit;
}

/** The unit a measurement is entered and shown in. */
export function bodyUnit(kind: BodyKind, { unit: weight, lengthUnit }: BodyUnits): string {
  const { unit } = BODY_METRICS[kind];
  return unit === "weight" ? weight : unit === "cm" ? lengthUnit : unit;
}

/** A stored value in the display unit. */
export function shownValue(kind: BodyKind, value: number, { unit: weight, lengthUnit }: BodyUnits): number {
  const { unit } = BODY_METRICS[kind];
  return unit === "weight" ? fromKg(value, weight) : unit === "cm" ? fromCm(value, lengthUnit) : value;
}

/** An entered value as it is stored. */
export function storedValue(kind: BodyKind, value: number, { unit: weight, lengthUnit }: BodyUnits): number {
  const { unit } = BODY_METRICS[kind];
  return unit === "weight" ? toKg(value, weight) : unit === "cm" ? toCm(value, lengthUnit) : value;
}

/** Whether an entered value can be meant: above zero, and below 100 for a share. */
export function isPlausible(kind: BodyKind, value: number | null): value is number {
  return value !== null && value > 0 && (BODY_METRICS[kind].unit !== "%" || value < 100);
}

/**
 * The value that applied at a moment: the latest one logged up to then. Workouts from before the
 * first entry use that first one. 0 when nothing is logged.
 */
export function valueAt(sorted: BodyEntry[], time: number): number {
  return (sorted.findLast((entry) => entry.time <= time) ?? sorted[0])?.value ?? 0;
}

/** The last weigh-in up to the end of a day, or null: unlike `valueAt`, a later one is never used. */
export function weighedBy(sorted: BodyEntry[], time: number): number | null {
  const day = dayStart(time);
  return sorted.findLast((entry) => dayStart(entry.time) <= day)?.value ?? null;
}

/**
 * The weight actually moved in a set. Body-weight exercises add the body to the extra load, assisted
 * ones take the help away from it; without a known body weight the logged number stays as it is.
 */
export function movedWeight(weight: number | null, measurement: Measurement, bodyKg: number): number {
  const share = MEASUREMENTS[measurement].bodyShare;
  return bodyKg > 0 && share !== 0 ? Math.max(0, bodyKg + share * (weight ?? 0)) : (weight ?? 0);
}

/** The value of a date input for a moment, in local time. */
export function toDateInput(time: number): string {
  const day = new Date(time);
  const two = (value: number) => String(value).padStart(2, "0");
  return `${day.getFullYear()}-${two(day.getMonth() + 1)}-${two(day.getDate())}`;
}

/**
 * The moment meant by a date input: the previous one when the day is unchanged, otherwise noon.
 * @returns null for an empty or incomplete input
 */
export function fromDateInput(text: string, previous: number): number | null {
  if (text === toDateInput(previous)) {
    return previous;
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12).getTime() : null;
}

/** The latest logged value of every measurement the calculators use, and the profile. */
export function bodyNumbersOf(
  entries: BodyEntry[],
  profile: { sex: Sex; birthYear: number; heightCm: number },
  now: number,
): BodyNumbers {
  const latest = (kind: BodyKind) => entriesOf(entries, kind).at(-1)?.value ?? 0;
  return {
    sex: profile.sex,
    age: profile.birthYear > 0 ? new Date(now).getFullYear() - profile.birthYear : 0,
    heightCm: profile.heightCm,
    weightKg: latest("weight"),
    neckCm: latest("neck"),
    waistCm: latest("waist"),
    hipsCm: latest("hips"),
    bodyFat: latest("bodyFat"),
  };
}
