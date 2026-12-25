import { toKg } from "../units";
import { groupRows } from "./exchange";
import { baseName, columnsOf, measured, parseNumber, writeCsv } from "./shared";
import type { Format, FlatSet } from "./types";

/** Parses "2025-01-31 18:04:05 +0000"; without an offset the time is local. NaN when unreadable. */
export function parseFitbodDate(text: string): number {
  const [, day, time, hours, minutes] =
    /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}(?::\d{2})?)(?: ?([+-]\d{2}):?(\d{2})| ?Z)?$/.exec(text.trim()) ?? [];
  const zone = hours === undefined ? (/Z$/.test(text.trim()) ? "Z" : "") : `${hours}:${minutes}`;
  return new Date(`${day}T${time}${zone}`).getTime();
}

function fitbodDate(time: number): string {
  const [day, clock] = new Date(time).toISOString().split("T");
  return `${day} ${clock!.slice(0, 8)} +0000`;
}

/**
 * Fitbod's WorkoutExport.csv. Weights are always kilograms; there are no workout names, so rows
 * sharing a time stamp form one workout.
 */
export const fitbod: Format = {
  id: "fitbod",
  name: "Fitbod",
  detect({ headers }) {
    const names = headers.map(baseName);
    return names.includes("Exercise") && names.includes("isWarmup");
  },
  read({ rows }) {
    const { cell } = columnsOf(rows);
    const sets = rows.map((row): FlatSet => ({
      workout: "Fitbod",
      startedAt: parseFitbodDate(cell(row, "Date")),
      duration: 0,
      workoutNotes: "",
      exercise: cell(row, "Exercise").trim(),
      exerciseNotes: "",
      superset: "",
      type: cell(row, "isWarmup").toLowerCase() === "true" ? "warmup" : "normal",
      // "multiplier" doubles a dumbbell weight in Fitbod's totals; the set keeps the weight as logged
      weight: measured(parseNumber(cell(row, "Weight"))),
      reps: measured(parseNumber(cell(row, "Reps"))),
      distance: measured(parseNumber(cell(row, "Distance"))),
      seconds: measured(parseNumber(cell(row, "Duration"))),
      rpe: null,
      incline: measured(parseNumber(cell(row, "Incline"))),
      level: measured(parseNumber(cell(row, "Resistance"))),
      side: null,
      notes: cell(row, "Note"),
    }));
    return groupRows(sets, "kg");
  },
  cannot: [
    "workoutNames",
    "workoutNotes",
    "exerciseNotes",
    "rpe",
    "restTimes",
    "supersets",
    "sides",
    "setTypes",
    "dropSets",
    "calories",
  ],
  write(log) {
    const header = [
      "Date",
      "Exercise",
      "Reps",
      "Weight(kg)",
      "Duration(s)",
      "Distance(m)",
      "Incline",
      "Resistance",
      "isWarmup",
      "Note",
      "multiplier",
    ];
    const lines = log.workouts.flatMap((workout) =>
      workout.exercises.flatMap((entry) =>
        entry.sets.map((set) => [
          fitbodDate(workout.startedAt),
          entry.name,
          set.reps ?? 0,
          set.weight === null ? 0 : toKg(set.weight, log.unit ?? "kg"),
          set.seconds ?? 0,
          set.distance ?? 0,
          set.incline ?? 0,
          set.level ?? 0,
          String(set.type === "warmup"),
          set.notes,
          1,
        ]),
      ),
    );
    return writeCsv([header, ...lines], ",");
  },
};
