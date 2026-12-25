import { parseClock } from "../units";
import { columnsOf, parseNumber, parseStamp } from "./shared";
import type { Format, RawSet } from "./types";

const METRES: Record<string, number> = { km: 1000, m: 1, mi: 1609.344, ft: 0.3048 };

/** FitNotes writes no workout names or times, so every day is one workout. Import only. */
export const fitnotes: Format = {
  id: "fitnotes",
  name: "FitNotes",
  detect: (headers) => headers.includes("Exercise") && headers.includes("Category") && headers.includes("Date"),
  read(rows) {
    const { cell, header } = columnsOf(rows);
    const sets = rows.map((row): RawSet => ({
      workout: "FitNotes",
      startedAt: parseStamp(`${cell(row, "Date")} 12:00:00`),
      duration: 0,
      workoutNotes: "",
      exercise: cell(row, "Exercise").trim(),
      exerciseNotes: "",
      superset: "",
      type: "normal",
      weight: parseNumber(cell(row, "Weight")),
      reps: parseNumber(cell(row, "Reps")),
      distance: parseNumber(cell(row, "Distance")) * (METRES[cell(row, "Distance Unit").toLowerCase()] ?? 1000),
      seconds: parseClock(cell(row, "Time")) ?? 0,
      rpe: null,
      notes: cell(row, "Comment"),
    }));
    // Older exports name the unit in the header, newer ones in a column
    const unit = `${header("Weight")} ${rows[0] ? cell(rows[0], "Weight Unit") : ""}`;
    return { unit: /lb/i.test(unit) ? "lb" : /kg/i.test(unit) ? "kg" : null, sets };
  },
};
