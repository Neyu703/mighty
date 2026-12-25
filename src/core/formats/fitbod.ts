import { columnsOf, parseNumber } from "./shared";
import type { Format, RawSet } from "./types";

/** Parses "2025-01-31 18:04:05 +0000"; without an offset the time is local. NaN when unreadable. */
export function parseFitbodDate(text: string): number {
  const [, day, time, hours, minutes] =
    /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}(?::\d{2})?)(?: ?([+-]\d{2}):?(\d{2})| ?Z)?$/.exec(text.trim()) ?? [];
  const zone = hours === undefined ? (/Z$/.test(text.trim()) ? "Z" : "") : `${hours}:${minutes}`;
  return new Date(`${day}T${time}${zone}`).getTime();
}

/**
 * Fitbod's WorkoutExport.csv. Weights are always kilograms; there are no workout names, so rows
 * sharing a time stamp form one workout. Import only.
 */
export const fitbod: Format = {
  id: "fitbod",
  name: "Fitbod",
  detect: (headers) => headers.includes("Exercise") && headers.includes("isWarmup"),
  read(rows) {
    const { cell } = columnsOf(rows);
    const sets = rows.map((row): RawSet => ({
      workout: "Fitbod",
      startedAt: parseFitbodDate(cell(row, "Date")),
      duration: 0,
      workoutNotes: "",
      exercise: cell(row, "Exercise").trim(),
      exerciseNotes: "",
      superset: "",
      type: cell(row, "isWarmup").toLowerCase() === "true" ? "warmup" : "normal",
      // "multiplier" doubles a dumbbell weight in Fitbod's totals; the set keeps the weight as logged
      weight: parseNumber(cell(row, "Weight")),
      reps: parseNumber(cell(row, "Reps")),
      distance: parseNumber(cell(row, "Distance")),
      seconds: parseNumber(cell(row, "Duration")),
      rpe: null,
      notes: cell(row, "Note"),
    }));
    return { unit: "kg", sets };
  },
};
