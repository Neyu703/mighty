import type { Measurement, SetType } from "../data/measurements";
import { parseCsv, type CsvRow } from "./csv";
import { newId } from "./ids";
import { guessMuscles } from "./muscleGuess";
import type { Exercise, SetEntry, WeightUnit, Workout } from "./types";
import { fromKg, toKg } from "./units";

const REST_TIMER_MARKER = "Rest Timer";
const TYPE_BY_MARKER: Record<string, SetType> = { W: "warmup", D: "drop", F: "failure" };

/** Set values as written in the file, before units and exercises are resolved. */
interface RawSet {
  date: string;
  workout: string;
  duration: number;
  exercise: string;
  marker: string;
  weight: number;
  reps: number;
  /** Metres. */
  distance: number;
  seconds: number;
  rpe: number | null;
  notes: string;
  workoutNotes: string;
}

export interface StrongFile {
  /** Unit named by the weight column; null for the old export, which has none. */
  unit: WeightUnit | null;
  sets: RawSet[];
}

export type ImportErrorCode = "notStrong" | "noData";

export class ImportError extends Error {
  constructor(readonly code: ImportErrorCode) {
    super(code);
  }
}

/** Parses "2520", "1h 8m" or "42m" into seconds; 0 when unreadable. */
export function parseDuration(text: string): number {
  if (/^\d+$/.test(text)) {
    return Number(text);
  }
  const [, hours, minutes, seconds] = /^(?:(\d+)h)?\s*(?:(\d+)m)?\s*(?:(\d+)s)?$/.exec(text.trim()) ?? [];
  return Number(hours ?? 0) * 3600 + Number(minutes ?? 0) * 60 + Number(seconds ?? 0);
}

function parseNumber(text: string): number {
  const value = Number(text.replace(",", "."));
  return Number.isFinite(value) ? value : 0;
}

/**
 * Reads both Strong export formats (old comma, new semicolon); rest timer rows are dropped.
 * @throws ImportError for other files and files without sets
 */
export function readStrongCsv(text: string): StrongFile {
  const rows: CsvRow[] = parseCsv(text);
  const columns = new Map(Object.keys(rows[0] ?? {}).map((header) => [header.replace(/\s*\(.*\)\s*$/, ""), header]));
  if (!columns.has("Date") || !columns.has("Exercise Name")) {
    throw new ImportError(rows.length === 0 ? "noData" : "notStrong");
  }
  // The new export gives metres, the old one kilometres
  const metresPerUnit = /meter/i.test(columns.get("Distance") ?? "") ? 1 : 1000;
  const sets = rows.flatMap((row): RawSet[] => {
    const cell = (column: string): string => row[columns.get(column) ?? ""] ?? "";
    if (cell("Set Order") === REST_TIMER_MARKER || cell("Date") === "") {
      return [];
    }
    return [
      {
        date: cell("Date"),
        workout: cell("Workout Name"),
        duration: parseDuration(cell("Duration")),
        exercise: cell("Exercise Name").trim(),
        marker: cell("Set Order"),
        weight: parseNumber(cell("Weight")),
        reps: parseNumber(cell("Reps")),
        distance: parseNumber(cell("Distance")) * metresPerUnit,
        seconds: parseNumber(cell("Seconds")),
        rpe: cell("RPE") === "" ? null : parseNumber(cell("RPE")),
        notes: cell("Notes"),
        workoutNotes: cell("Workout Notes"),
      },
    ];
  });
  if (sets.length === 0) {
    throw new ImportError("noData");
  }
  const weightHeader = columns.get("Weight") ?? "";
  const unit = /\blbs?\b/i.test(weightHeader) ? "lb" : /\bkg\b/i.test(weightHeader) ? "kg" : null;
  return { unit, sets };
}

/** Picks the measurement of an exercise missing from the catalogue from what was logged. */
export function inferMeasurement(
  name: string,
  sets: Pick<RawSet, "weight" | "reps" | "distance" | "seconds">[],
): Measurement {
  const has = (field: "weight" | "reps" | "distance" | "seconds"): boolean => sets.some((set) => set[field] > 0);
  if (/\(assisted\)/i.test(name)) {
    return "assisted";
  }
  if (has("reps")) {
    return has("weight") ? "weightReps" : "reps";
  }
  if (has("distance")) {
    return "distanceDuration";
  }
  return has("weight") ? "weightDuration" : "duration";
}

export interface StrongImport {
  workouts: Workout[];
  /** Exercises that had to be created. */
  exercises: Exercise[];
  /** Workouts already present, which were left untouched. */
  skipped: number;
}

const workoutKey = (startedAt: number, name: string): string => `${startedAt}|${name}`;

function toSetEntry(raw: RawSet, measurement: Measurement, unit: WeightUnit): SetEntry {
  const positive = (value: number): number | null => (value > 0 ? value : null);
  const weight = positive(raw.weight);
  return {
    id: newId(),
    type: TYPE_BY_MARKER[raw.marker] ?? "normal",
    weight: weight === null ? (measurement === "weightReps" ? 0 : null) : toKg(weight, unit),
    reps: measurement === "distanceDuration" ? null : positive(raw.reps),
    distance: positive(raw.distance),
    seconds: positive(raw.seconds),
    rpe: raw.rpe !== null && raw.rpe > 0 ? raw.rpe : null,
    side: null,
    notes: raw.notes,
    done: true,
  };
}

function groupBy<Item>(items: Item[], keyOf: (item: Item) => string): Map<string, Item[]> {
  const groups = new Map<string, Item[]>();
  for (const item of items) {
    const key = keyOf(item);
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return groups;
}

/**
 * Converts a parsed Strong file into workouts, matching exercises by name.
 * @param file parsed file
 * @param fallbackUnit unit to assume when the file names none
 * @param known catalogue and custom exercises
 * @param existing stored workouts; a workout with the same start and name is skipped
 */
export function buildImport(
  file: StrongFile,
  fallbackUnit: WeightUnit,
  known: Exercise[],
  existing: Workout[],
): StrongImport {
  const unit = file.unit ?? fallbackUnit;
  const byName = new Map(known.map((exercise) => [exercise.name.toLowerCase(), exercise]));
  const created: Exercise[] = [];
  for (const [key, sets] of groupBy(file.sets, (set) => set.exercise.toLowerCase())) {
    if (!byName.has(key)) {
      const name = sets[0]!.exercise;
      const exercise: Exercise = {
        id: newId(),
        name,
        equipment: "other",
        measurement: inferMeasurement(name, sets),
        unilateral: false,
        ...guessMuscles(name),
      };
      byName.set(key, exercise);
      created.push(exercise);
    }
  }
  const present = new Set(existing.map((workout) => workoutKey(workout.startedAt, workout.name)));
  let skipped = 0;
  const workouts: Workout[] = [];
  for (const sets of groupBy(file.sets, (set) => `${set.date}|${set.workout}`).values()) {
    const first = sets[0]!;
    // "2022-02-28 11:49:43" is local time; the T makes every browser parse it
    const startedAt = new Date(first.date.replace(" ", "T")).getTime();
    if (Number.isNaN(startedAt) || present.has(workoutKey(startedAt, first.workout))) {
      skipped++;
      continue;
    }
    workouts.push({
      id: newId(),
      name: first.workout,
      startedAt,
      endedAt: startedAt + first.duration * 1000,
      notes: sets.find((set) => set.workoutNotes !== "")?.workoutNotes ?? "",
      exercises: [...groupBy(sets, (set) => set.exercise.toLowerCase())].map(([key, exerciseSets]) => {
        const exercise = byName.get(key)!;
        return {
          id: newId(),
          exerciseId: exercise.id,
          notes: "",
          supersetId: null,
          restSeconds: null,
          sets: exerciseSets.map((raw) => toSetEntry(raw, exercise.measurement, unit)),
        };
      }),
    });
  }
  return { workouts, exercises: created, skipped };
}

const MARKER_BY_TYPE: Partial<Record<SetType, string>> = { warmup: "W", drop: "D", failure: "F" };

function csvCell(value: string | number | null): string {
  const text = value === null ? "" : String(value);
  return /[";\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function localStamp(time: number): string {
  const date = new Date(time);
  const pad = (value: number): string => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

/** Writes all workouts in Strong's semicolon format, so other tools can read them. */
export function writeStrongCsv(workouts: Workout[], nameOf: (exerciseId: string) => string, unit: WeightUnit): string {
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
  const lines = [...workouts]
    .sort((first, second) => first.startedAt - second.startedAt)
    .flatMap((workout, index) =>
      workout.exercises.flatMap((entry) => {
        let order = 0;
        return entry.sets.map((set) => [
          index + 1,
          localStamp(workout.startedAt),
          workout.name,
          Math.round(((workout.endedAt ?? workout.startedAt) - workout.startedAt) / 1000),
          nameOf(entry.exerciseId),
          MARKER_BY_TYPE[set.type] ?? ++order,
          set.weight === null ? null : fromKg(set.weight, unit),
          set.reps,
          set.rpe,
          set.distance,
          set.seconds,
          set.notes,
          workout.notes,
        ]);
      }),
    );
  return [header, ...lines].map((line) => line.map(csvCell).join(";")).join("\n") + "\n";
}
