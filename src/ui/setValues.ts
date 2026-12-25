import type { Measurement, SetField } from "../data/measurements";
import type { SetEntry, WeightUnit } from "../core/types";
import { formatClock, fromKg, parseClock, parseDecimal, toKg } from "../core/units";
import type { Messages } from "../i18n/en";

/** Text shown in an input for one field of a set; distance is entered in kilometres. */
export function fieldText(set: SetEntry, field: SetField, unit: WeightUnit): string {
  const value = set[field] ?? null;
  if (value === null) {
    return "";
  }
  if (field === "weight") {
    return String(fromKg(value, unit));
  }
  if (field === "distance") {
    return String(Math.round(value) / 1000);
  }
  return field === "seconds" ? formatClock(value) : String(value);
}

export function parseField(text: string, field: SetField, unit: WeightUnit): number | null {
  if (field === "seconds") {
    return parseClock(text);
  }
  const value = parseDecimal(text);
  if (value === null) {
    return null;
  }
  if (field === "weight") {
    return toKg(value, unit);
  }
  if (field === "distance") {
    return value * 1000;
  }
  // Levels and inclines come in halves
  return field === "level" || field === "incline" ? value : Math.round(value);
}

/** One-line summary such as "80 kg × 8" or "2.5 km · 12:00". */
export function setSummary(set: SetEntry, unit: WeightUnit): string {
  const weight = set.weight === null ? "" : `${fieldText(set, "weight", unit)} ${unit}`;
  const reps = set.reps === null ? "" : weight ? ` × ${set.reps}` : `× ${set.reps}`;
  const rest = [
    set.distance === null ? "" : `${fieldText(set, "distance", unit)} km`,
    set.seconds === null ? "" : fieldText(set, "seconds", unit),
    typeof set.level === "number" ? `Level ${set.level}` : "",
    typeof set.incline === "number" ? `${set.incline} %` : "",
    typeof set.calories === "number" ? `${set.calories} kcal` : "",
  ];
  return [weight + reps, ...rest].filter(Boolean).join(" · ") || "–";
}

export function fieldLabel(field: SetField, measurement: Measurement, unit: WeightUnit, m: Messages): string {
  if (field !== "weight") {
    return m.fields[field];
  }
  if (measurement === "weightedBodyweight") {
    return m.fields.extraWeight;
  }
  return measurement === "assisted" ? m.fields.assistWeight : unit;
}
