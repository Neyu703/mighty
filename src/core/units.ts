import { CM_PER_INCH } from "../shared/number";
import type { LengthUnit, WeightUnit } from "./types";

const KG_PER_LB = 0.45359237;

/** Converts stored kilograms into the display unit, rounded to two decimals. */
export function fromKg(kilograms: number, unit: WeightUnit): number {
  return Math.round((unit === "kg" ? kilograms : kilograms / KG_PER_LB) * 100) / 100;
}

/** Converts an entered value into stored kilograms. */
export function toKg(value: number, unit: WeightUnit): number {
  return unit === "kg" ? value : value * KG_PER_LB;
}

/** Stored centimetres in the display unit; inches are rounded to one decimal. */
export function fromCm(cm: number, unit: LengthUnit): number {
  return unit === "cm" ? cm : Math.round((cm / CM_PER_INCH) * 10) / 10;
}

/** Converts an entered length into stored centimetres. */
export function toCm(value: number, unit: LengthUnit): number {
  return unit === "cm" ? value : Math.round(value * CM_PER_INCH * 100) / 100;
}

/** Exercises that are logged in another unit than the rest, by exercise id. */
export type UnitOverrides = Record<string, WeightUnit>;

/** Choosing the unit of the app drops the override, so the exercise follows later changes again. */
export function withUnit(
  overrides: UnitOverrides,
  exerciseId: string,
  unit: WeightUnit,
  appUnit: WeightUnit,
): UnitOverrides {
  const { [exerciseId]: _removed, ...others } = overrides;
  return unit === appUnit ? others : { ...others, [exerciseId]: unit };
}

/** Own steps and bar weights are entered in the unit of the app and mean nothing in the other one. */
export const inUnit = <Values extends object>(own: Values, unit: WeightUnit, appUnit: WeightUnit): Values | object =>
  unit === appUnit ? own : {};

export { formatClock, parseClock, parseDecimal } from "../shared/number";
