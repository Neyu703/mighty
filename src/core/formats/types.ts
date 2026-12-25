import type { SetType } from "../../data/measurements";
import type { Workout, WeightUnit } from "../types";
import type { CsvRow } from "../csv";

/** One set as written in a file, with time and distance already normalised. */
export interface RawSet {
  workout: string;
  /** Epoch milliseconds; NaN when the date is unreadable. */
  startedAt: number;
  /** Seconds, 0 when unknown. */
  duration: number;
  workoutNotes: string;
  exercise: string;
  exerciseNotes: string;
  superset: string;
  type: SetType;
  /** In the file's unit. */
  weight: number;
  reps: number;
  /** Metres. */
  distance: number;
  seconds: number;
  rpe: number | null;
  notes: string;
  /** Rest after this set in seconds, when the file records it. */
  rest?: number;
}

export interface ParsedFile {
  /** Unit of the weights; null when the file does not say. */
  unit: WeightUnit | null;
  sets: RawSet[];
}

/** Something a format cannot express. */
export type Loss = "supersets" | "sides" | "exerciseNotes" | "setNotes" | "restTimes" | "setTypes" | "cardioExtras";

export type FormatId = "strong" | "hevy" | "fitnotes" | "fitbod";

export interface Format {
  id: FormatId;
  name: string;
  detect(headers: string[]): boolean;
  read(rows: CsvRow[]): ParsedFile;
  /** Present for formats that can be written. */
  writer?: {
    cannot: Loss[];
    write(workouts: Workout[], nameOf: (exerciseId: string) => string, unit: WeightUnit): string;
  };
}
