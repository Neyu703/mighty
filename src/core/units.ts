import type { WeightUnit } from "./types";

const KG_PER_LB = 0.45359237;

/** Converts stored kilograms into the display unit, rounded to two decimals. */
export function fromKg(kilograms: number, unit: WeightUnit): number {
  return Math.round((unit === "kg" ? kilograms : kilograms / KG_PER_LB) * 100) / 100;
}

/** Converts an entered value into stored kilograms. */
export function toKg(value: number, unit: WeightUnit): number {
  return unit === "kg" ? value : value * KG_PER_LB;
}

export { formatClock, parseClock, parseDecimal } from "../shared/number";
