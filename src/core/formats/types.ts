import type { CardioField, SetType } from "../../data/measurements";
import type { WeightUnit } from "../types";
import type { CsvRow } from "../csv";

/** Raised whenever the shape below changes in a way older readers would get wrong. */
export const EXCHANGE_VERSION = 1;

/**
 * The model every tracker is read into and written from, so no format is ever converted straight
 * into another. Unknown values are null or "".
 */
export interface ExchangeLog {
  version: typeof EXCHANGE_VERSION;
  /** Unit of all weights; null when the file does not say. */
  unit: WeightUnit | null;
  workouts: ExchangeWorkout[];
}

export interface ExchangeWorkout {
  name: string;
  /** Instant in epoch milliseconds, local time of the device where a file has no zone; NaN when unreadable. */
  startedAt: number;
  /** Seconds, 0 when unknown. */
  duration: number;
  notes: string;
  exercises: ExchangeExercise[];
}

export interface ExchangeExercise {
  name: string;
  notes: string;
  /** Exercises of a workout sharing this text are a superset. */
  superset: string;
  /** Rest after each set in seconds, unless a set says otherwise. */
  restSeconds: number | null;
  sets: ExchangeSet[];
}

export interface ExchangeSet extends Partial<Record<CardioField, number | null>> {
  type: SetType;
  /** In the unit of the log. */
  weight: number | null;
  reps: number | null;
  /** Metres. */
  distance: number | null;
  seconds: number | null;
  rpe: number | null;
  side: "left" | "right" | null;
  notes: string;
  /** Own rest after this set; null uses the one of the exercise. */
  restSeconds: number | null;
}

/** One row of a flat file, before rows are grouped into workouts and exercises. */
export interface FlatSet extends Omit<ExchangeSet, "restSeconds"> {
  workout: string;
  startedAt: number;
  duration: number;
  workoutNotes: string;
  exercise: string;
  exerciseNotes: string;
  superset: string;
  /** Rest after this set in seconds, when the file records it. */
  rest?: number;
}

/** Something a format cannot express. */
export type Loss =
  | "supersets"
  | "sides"
  | "exerciseNotes"
  | "setNotes"
  | "workoutNotes"
  | "workoutNames"
  | "times"
  | "rpe"
  | "restTimes"
  | "setTypes"
  | "dropSets"
  | "warmups"
  | "cardioExtras"
  | "calories";

export type FormatId = "strong" | "hevy" | "fitnotes" | "fitbod";
export type ReaderId = FormatId | "stronglifts" | "jefit" | "liftosaur";

/** A file as adapters get it: not every app writes a single table, so the text comes along. */
export interface SourceFile {
  text: string;
  /** Records of the file read as one CSV table. */
  rows: CsvRow[];
  /** Header names of that table as written, unit suffixes included. */
  headers: string[];
}

/** Reads the export of one app. A further tracker is added by writing its adapter and listing it. */
export interface Reader {
  id: ReaderId;
  name: string;
  /** The layout was never checked against a real export of the app. */
  experimental?: boolean;
  detect(file: SourceFile): boolean;
  read(file: SourceFile): ExchangeLog;
}

/** An adapter that writes files too. */
export interface Format extends Reader {
  id: FormatId;
  cannot: Loss[];
  write(log: ExchangeLog): string;
}
