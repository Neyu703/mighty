import { groupRows } from "./exchange";
import { measured, pad, parseNumber, parseStamp } from "./shared";
import type { FlatSet, Reader } from "./types";

const DATE = "Date (yyyy/mm/dd)";
const REPS_HEADER = /^Set (\d+) \(Reps\)$/i;

/** "10:56 PM" or "22:56" as "22:56"; "" when unreadable. */
export function parseTwelveHour(text: string): string {
  const [, hour, minute, half] = /^(\d{1,2}):(\d{2})\s*(?:([ap])\.?m\.?)?$/i.exec(text.trim()) ?? [];
  if (hour === undefined) {
    return "";
  }
  const hours = half === undefined ? Number(hour) : (Number(hour) % 12) + (half.toLowerCase() === "p" ? 12 : 0);
  return hours < 24 && Number(minute) < 60 ? `${pad(hours)}:${minute}` : "";
}

/**
 * StrongLifts 5x5: one row per exercise, its sets in "Set N (Reps)" and "Set N (KG|LB)" columns.
 * The headers differ only in the part in brackets, so cells are looked up by their full name.
 */
export const stronglifts: Reader = {
  id: "stronglifts",
  name: "StrongLifts 5x5",
  experimental: true,
  detect: ({ headers }) => headers.includes(DATE) && headers.some((header) => REPS_HEADER.test(header)),
  read({ rows, headers }) {
    const columns = headers.flatMap((reps) => {
      const number = REPS_HEADER.exec(reps)?.[1];
      const pattern = new RegExp(`^Set ${number} \\((KG|LB)\\)$`, "i");
      const weight = number === undefined ? undefined : headers.find((header) => pattern.test(header));
      return weight === undefined ? [] : [{ reps, weight }];
    });
    const sets = rows.flatMap((row): FlatSet[] => {
      const day = row[DATE]!.replaceAll("/", "-");
      const at = (header: string): number => {
        const clock = parseTwelveHour(row[header] ?? "");
        return clock === "" ? Number.NaN : parseStamp(`${day} ${clock}:00`);
      };
      const start = at("Start Time (h:mm)");
      const base = {
        workout: row["Workout Name"] || "StrongLifts",
        startedAt: Number.isNaN(start) ? parseStamp(`${day} 12:00:00`) : start,
        duration: Math.max(0, Math.round((at("End Time (h:mm)") - start) / 1000)) || 0,
        workoutNotes: "",
        exercise: (row["Exercise"] ?? "").trim(),
        exerciseNotes: row["Notes"] ?? "",
        superset: "",
      };
      return columns.flatMap((column): FlatSet[] => {
        const reps = parseNumber(row[column.reps]!);
        // Zero reps is a set that was not done
        if (base.exercise === "" || reps <= 0) {
          return [];
        }
        const weight = measured(parseNumber(row[column.weight]!));
        return [
          { ...base, type: "normal", weight, reps, distance: null, seconds: null, rpe: null, side: null, notes: "" },
        ];
      });
    });
    const unit = columns[0] ? (/\(LB\)/i.test(columns[0].weight) ? "lb" : "kg") : null;
    return groupRows(sets, unit);
  },
};
