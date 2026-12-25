import type { WeightUnit } from "../types";
import { fromKg, toKg } from "../units";
import { groupRows } from "./exchange";
import { columnsOf, measured, optionalNumber, parseNumber } from "./shared";
import type { FlatSet, Reader } from "./types";

const unitOf = (text: string): WeightUnit | null => (text === "kg" || text === "lb" ? text : null);

/** Liftosaur's history export: one row per planned set, done or not. */
export const liftosaur: Reader = {
  id: "liftosaur",
  name: "Liftosaur",
  experimental: true,
  detect: ({ headers }) => ["Workout DateTime", "Exercise", "Completed Reps"].every((name) => headers.includes(name)),
  read({ rows }) {
    const { cell } = columnsOf(rows);
    // Every set names its own unit; the log has one, so the others are converted to it
    const unit = rows.map((row) => unitOf(cell(row, "Completed Weight Unit"))).find((own) => own !== null) ?? null;
    const sets = rows.flatMap((row): FlatSet[] => {
      const reps = measured(parseNumber(cell(row, "Completed Reps")));
      const seconds = measured(parseNumber(cell(row, "Completed Set Time Seconds")));
      if (reps === null && seconds === null) {
        return [];
      }
      const own = unitOf(cell(row, "Completed Weight Unit"));
      const value = parseNumber(cell(row, "Completed Weight Value"));
      const weight = unit && own && own !== unit ? fromKg(toKg(value, own), unit) : value;
      return [
        {
          workout: cell(row, "Day Name") || "Liftosaur",
          startedAt: new Date(cell(row, "Workout DateTime")).getTime(),
          duration: 0,
          workoutNotes: "",
          exercise: cell(row, "Exercise").trim(),
          exerciseNotes: cell(row, "Notes"),
          superset: "",
          type: ["1", "true"].includes(cell(row, "Is Warmup Set?")) ? "warmup" : "normal",
          weight: measured(weight),
          reps,
          distance: null,
          seconds,
          rpe: optionalNumber(cell(row, "Completed RPE")),
          side: null,
          notes: "",
        },
      ];
    });
    return groupRows(sets, unit);
  },
};
