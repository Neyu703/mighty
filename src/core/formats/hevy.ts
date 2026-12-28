import type { SetType } from "../../data/measurements";
import { fromKg, toKg } from "../units";
import { groupRows } from "./exchange";
import { columnsOf, measured, optionalNumber, pad, parseNumber, writeCsv } from "./shared";
import type { Format, FlatSet } from "./types";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const TYPES: Record<string, SetType> = { normal: "normal", warmup: "warmup", dropset: "drop", failure: "failure" };
const NAMES: Record<SetType, string> = {
  normal: "normal",
  warmup: "warmup",
  drop: "dropset",
  failure: "failure",
  // Hevy has no name for these, so they travel as ordinary sets
  partial: "normal",
  myo: "normal",
  backoff: "normal",
};

/** Parses Hevy's "22 Dec 2025, 08:00"; NaN when unreadable. */
export function parseHevyDate(text: string): number {
  const [, day, month, year, hour, minute] = /^(\d{1,2}) (\w{3}) (\d{4}), (\d{1,2}):(\d{2})$/.exec(text) ?? [];
  const index = MONTHS.indexOf(month ?? "");
  return index < 0 ? Number.NaN : new Date(Number(year), index, Number(day), Number(hour), Number(minute)).getTime();
}

function hevyDate(time: number): string {
  const date = new Date(time);
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}, ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Hevy's own export. Hevy itself cannot read it back; other trackers can. */
export const hevy: Format = {
  id: "hevy",
  name: "Hevy",
  detect: ({ headers }) => headers.includes("exercise_title") && headers.includes("start_time"),
  read({ rows }) {
    const { cell, header } = columnsOf(rows);
    const pounds = header("weight_lbs") !== "";
    const miles = header("distance_miles") !== "";
    const sets = rows.map((row): FlatSet => {
      const startedAt = parseHevyDate(cell(row, "start_time"));
      const ended = parseHevyDate(cell(row, "end_time"));
      return {
        workout: cell(row, "title"),
        startedAt,
        duration: Math.max(0, Math.round((ended - startedAt) / 1000)) || 0,
        workoutNotes: cell(row, "description"),
        exercise: cell(row, "exercise_title").trim(),
        exerciseNotes: cell(row, "exercise_notes"),
        superset: cell(row, "superset_id"),
        type: TYPES[cell(row, "set_type")] ?? "normal",
        weight: measured(parseNumber(cell(row, pounds ? "weight_lbs" : "weight_kg"))),
        reps: measured(parseNumber(cell(row, "reps"))),
        distance: measured(
          parseNumber(cell(row, miles ? "distance_miles" : "distance_km")) * (miles ? 1609.344 : 1000),
        ),
        seconds: measured(parseNumber(cell(row, "duration_seconds"))),
        rpe: optionalNumber(cell(row, "rpe")),
        side: null,
        notes: "",
      };
    });
    return groupRows(sets, pounds ? "lb" : "kg");
  },
  cannot: ["cardioExtras", "setTypes", "sides", "setNotes", "restTimes"],
  write(log) {
    const header = [
      "title",
      "start_time",
      "end_time",
      "description",
      "exercise_title",
      "superset_id",
      "exercise_notes",
      "set_index",
      "set_type",
      "weight_kg",
      "reps",
      "distance_km",
      "duration_seconds",
      "rpe",
    ];
    const lines = log.workouts.flatMap((workout) => {
      const supersets = [...new Set(workout.exercises.map((entry) => entry.superset).filter(Boolean))];
      return workout.exercises.flatMap((entry) =>
        entry.sets.map((set, index) => [
          workout.name,
          hevyDate(workout.startedAt),
          hevyDate(workout.startedAt + workout.duration * 1000),
          workout.notes,
          entry.name,
          entry.superset ? supersets.indexOf(entry.superset) : null,
          entry.notes,
          index,
          NAMES[set.type],
          set.weight === null ? null : fromKg(toKg(set.weight, log.unit ?? "kg"), "kg"),
          set.reps,
          set.distance === null ? null : set.distance / 1000,
          set.seconds,
          set.rpe,
        ]),
      );
    });
    return writeCsv([header, ...lines], ",");
  },
};
