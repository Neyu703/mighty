import { parseClock } from "../units";
import { groupRows } from "./exchange";
import { baseName, columnsOf, localDay, measured, pad, parseNumber, parseStamp, writeCsv } from "./shared";
import type { Format, FlatSet } from "./types";

const METRES: Record<string, number> = { km: 1000, m: 1, mi: 1609.344, ft: 0.3048 };

const clock = (seconds: number): string =>
  `${Math.floor(seconds / 3600)}:${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}`;

/** FitNotes writes no workout names or times, so every day is one workout. */
export const fitnotes: Format = {
  id: "fitnotes",
  name: "FitNotes",
  detect({ headers }) {
    const names = headers.map(baseName);
    return names.includes("Exercise") && names.includes("Category") && names.includes("Date");
  },
  read({ rows }) {
    const { cell, header } = columnsOf(rows);
    const sets = rows.map((row): FlatSet => ({
      workout: "FitNotes",
      startedAt: parseStamp(`${cell(row, "Date")} 12:00:00`),
      duration: 0,
      workoutNotes: "",
      exercise: cell(row, "Exercise").trim(),
      exerciseNotes: "",
      superset: "",
      type: "normal",
      weight: measured(parseNumber(cell(row, "Weight"))),
      reps: measured(parseNumber(cell(row, "Reps"))),
      distance: measured(
        parseNumber(cell(row, "Distance")) * (METRES[cell(row, "Distance Unit").toLowerCase()] ?? 1000),
      ),
      seconds: measured(parseClock(cell(row, "Time")) ?? 0),
      rpe: null,
      side: null,
      notes: cell(row, "Comment"),
    }));
    // Older exports name the unit in the header, newer ones in a column
    const unit = `${header("Weight")} ${rows[0] ? cell(rows[0], "Weight Unit") : ""}`;
    return groupRows(sets, /lb/i.test(unit) ? "lb" : /kg/i.test(unit) ? "kg" : null);
  },
  cannot: [
    "workoutNames",
    "times",
    "workoutNotes",
    "exerciseNotes",
    "rpe",
    "restTimes",
    "setTypes",
    "warmups",
    "dropSets",
    "supersets",
    "sides",
    "cardioExtras",
  ],
  write(log) {
    const header = [
      "Date",
      "Exercise",
      "Category",
      "Weight",
      "Weight Unit",
      "Reps",
      "Distance",
      "Distance Unit",
      "Time",
      "Comment",
    ];
    const lines = log.workouts.flatMap((workout) =>
      workout.exercises.flatMap((entry) =>
        entry.sets.map((set) => [
          localDay(workout.startedAt),
          entry.name,
          "",
          set.weight,
          set.weight === null ? null : log.unit === "lb" ? "lbs" : "kgs",
          set.reps,
          set.distance === null ? null : set.distance / 1000,
          set.distance === null ? null : "km",
          set.seconds === null ? null : clock(set.seconds),
          set.notes,
        ]),
      ),
    );
    return writeCsv([header, ...lines], ",");
  },
};
