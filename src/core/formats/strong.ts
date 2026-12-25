import type { SetType } from "../../data/measurements";
import { fromKg } from "../units";
import { columnsOf, optionalNumber, pad, parseNumber, parseStamp, writeCsv } from "./shared";
import type { Format, RawSet } from "./types";

const REST_TIMER_MARKER = "Rest Timer";
const TYPE_BY_MARKER: Record<string, SetType> = { W: "warmup", D: "drop", F: "failure" };
const MARKER_BY_TYPE: Partial<Record<SetType, string>> = { warmup: "W", drop: "D", failure: "F" };

/** Parses "2520", "1h 8m" or "42m" into seconds; 0 when unreadable. */
export function parseDuration(text: string): number {
  if (/^\d+$/.test(text)) {
    return Number(text);
  }
  const [, hours, minutes, seconds] = /^(?:(\d+)h)?\s*(?:(\d+)m)?\s*(?:(\d+)s)?$/.exec(text.trim()) ?? [];
  return Number(hours ?? 0) * 3600 + Number(minutes ?? 0) * 60 + Number(seconds ?? 0);
}

function localStamp(time: number): string {
  const date = new Date(time);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

/**
 * Strong: the old comma export with or without note columns, and the newer semicolon export.
 */
export const strong: Format = {
  id: "strong",
  name: "Strong",
  detect: (headers) => headers.includes("Exercise Name") && headers.includes("Set Order"),
  read(rows) {
    const { header, cell } = columnsOf(rows);
    // The new export gives metres, the old one kilometres
    const metresPerUnit = /meter/i.test(header("Distance")) ? 1 : 1000;
    const sets: RawSet[] = [];
    for (const row of rows) {
      const marker = cell(row, "Set Order");
      if (marker === REST_TIMER_MARKER) {
        // A rest timer row follows the set it belongs to
        const previous = sets.at(-1);
        if (previous?.exercise === cell(row, "Exercise Name").trim()) {
          previous.rest = parseNumber(cell(row, "Seconds"));
        }
      } else if (cell(row, "Date") !== "") {
        sets.push({
          workout: cell(row, "Workout Name"),
          startedAt: parseStamp(cell(row, "Date")),
          duration: parseDuration(cell(row, "Duration")),
          workoutNotes: cell(row, "Workout Notes"),
          exercise: cell(row, "Exercise Name").trim(),
          exerciseNotes: "",
          superset: "",
          type: TYPE_BY_MARKER[marker] ?? "normal",
          weight: parseNumber(cell(row, "Weight")),
          reps: parseNumber(cell(row, "Reps")),
          distance: parseNumber(cell(row, "Distance")) * metresPerUnit,
          seconds: parseNumber(cell(row, "Seconds")),
          rpe: optionalNumber(cell(row, "RPE")),
          notes: cell(row, "Notes"),
        });
      }
    }
    const weight = header("Weight");
    return { unit: /\blbs?\b/i.test(weight) ? "lb" : /\bkg\b/i.test(weight) ? "kg" : null, sets };
  },
  writer: {
    cannot: ["cardioExtras", "setTypes", "supersets", "sides", "exerciseNotes"],
    write(workouts, nameOf, unit) {
      const header = [
        "Workout #",
        "Date",
        "Workout Name",
        "Duration (sec)",
        "Exercise Name",
        "Set Order",
        `Weight (${unit})`,
        "Reps",
        "RPE",
        "Distance (meters)",
        "Seconds",
        "Notes",
        "Workout Notes",
      ];
      const lines = workouts.flatMap((workout, index) =>
        workout.exercises.flatMap((entry) => {
          let order = 0;
          const start = [
            index + 1,
            localStamp(workout.startedAt),
            workout.name,
            Math.round(((workout.endedAt ?? workout.startedAt) - workout.startedAt) / 1000),
            nameOf(entry.exerciseId),
          ];
          return entry.sets.flatMap((set) => {
            const line = [
              ...start,
              MARKER_BY_TYPE[set.type] ?? ++order,
              set.weight === null ? null : fromKg(set.weight, unit),
              set.reps,
              set.rpe,
              set.distance,
              set.seconds,
              set.notes,
              workout.notes,
            ];
            const seconds = set.restSeconds ?? entry.restSeconds;
            const rest = [...start, REST_TIMER_MARKER, null, null, null, null, seconds, null, null];
            return seconds ? [line, rest] : [line];
          });
        }),
      );
      return writeCsv([header, ...lines], ";");
    },
  },
};
