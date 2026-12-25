import type { SetType } from "../../data/measurements";
import { groupRows } from "./exchange";
import { baseName, columnsOf, localStamp, measured, optionalNumber, parseNumber, parseStamp, writeCsv } from "./shared";
import type { ExchangeExercise, Format, FlatSet } from "./types";

const REST_TIMER_MARKER = "Rest Timer";
/** A note on an exercise is a row of its own. */
const NOTE_MARKER = "Note";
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

/**
 * Strong: the old comma export with or without note columns, and the newer semicolon export.
 * The newer layout is also what Hevy's importer takes.
 */
export const strong: Format = {
  id: "strong",
  name: "Strong",
  detect({ headers }) {
    const names = headers.map(baseName);
    return names.includes("Exercise Name") && names.includes("Set Order");
  },
  read({ rows }) {
    const { header, cell } = columnsOf(rows);
    // The new export gives metres, the old one kilometres
    const metresPerUnit = /meter/i.test(header("Distance")) ? 1 : 1000;
    const sets: FlatSet[] = [];
    const notes = new Map<string, string[]>();
    const exerciseOf = (date: string, name: string): string => `${date}|${name}`;
    const keys: string[] = [];
    for (const row of rows) {
      const marker = cell(row, "Set Order");
      const name = cell(row, "Exercise Name").trim();
      const key = exerciseOf(cell(row, "Date"), name);
      if (marker === REST_TIMER_MARKER) {
        // A rest timer row follows the set it belongs to
        const previous = sets.at(-1);
        if (previous?.exercise === name) {
          previous.rest = parseNumber(cell(row, "Seconds"));
        }
      } else if (marker === NOTE_MARKER) {
        notes.set(key, [...(notes.get(key) ?? []), cell(row, "Notes")]);
      } else if (cell(row, "Date") !== "") {
        keys.push(key);
        sets.push({
          workout: cell(row, "Workout Name"),
          startedAt: parseStamp(cell(row, "Date")),
          duration: parseDuration(cell(row, "Duration")),
          workoutNotes: cell(row, "Workout Notes"),
          exercise: name,
          exerciseNotes: "",
          superset: "",
          type: TYPE_BY_MARKER[marker] ?? "normal",
          weight: measured(parseNumber(cell(row, "Weight"))),
          reps: measured(parseNumber(cell(row, "Reps"))),
          distance: measured(parseNumber(cell(row, "Distance")) * metresPerUnit),
          seconds: measured(parseNumber(cell(row, "Seconds"))),
          rpe: optionalNumber(cell(row, "RPE")),
          side: null,
          notes: cell(row, "Notes"),
        });
      }
    }
    sets.forEach((set, index) => {
      set.exerciseNotes = notes.get(keys[index]!)?.join("\n") ?? "";
    });
    const weight = header("Weight");
    return groupRows(sets, /\blbs?\b/i.test(weight) ? "lb" : /\bkg\b/i.test(weight) ? "kg" : null);
  },
  cannot: ["cardioExtras", "setTypes", "supersets", "sides"],
  write(log) {
    const header = [
      "Workout #",
      "Date",
      "Workout Name",
      "Duration (sec)",
      "Exercise Name",
      "Set Order",
      `Weight (${log.unit ?? "kg"})`,
      "Reps",
      "RPE",
      "Distance (meters)",
      "Seconds",
      "Notes",
      "Workout Notes",
    ];
    const lines = log.workouts.flatMap((workout, index) => {
      const start = (entry: ExchangeExercise) => [
        index + 1,
        localStamp(workout.startedAt),
        workout.name,
        workout.duration,
        entry.name,
      ];
      return workout.exercises.flatMap((entry) => {
        let order = 0;
        const note = [...start(entry), NOTE_MARKER, null, null, null, null, null, entry.notes, workout.notes];
        const sets = entry.sets.flatMap((set) => {
          const line = [
            ...start(entry),
            MARKER_BY_TYPE[set.type] ?? ++order,
            set.weight,
            set.reps,
            set.rpe,
            set.distance,
            set.seconds,
            set.notes,
            workout.notes,
          ];
          const seconds = set.restSeconds ?? entry.restSeconds;
          const rest = [...start(entry), REST_TIMER_MARKER, null, null, null, null, seconds, null, workout.notes];
          return seconds ? [line, rest] : [line];
        });
        return entry.notes ? [note, ...sets] : sets;
      });
    });
    return writeCsv([header, ...lines], ";", true);
  },
};
