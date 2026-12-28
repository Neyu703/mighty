import { CARDIO_FIELDS } from "../../data/measurements";
import { parseCsv } from "../csv";
import { fitbod } from "./fitbod";
import { fitnotes } from "./fitnotes";
import { hevy } from "./hevy";
import { jefit } from "./jefit";
import { liftosaur } from "./liftosaur";
import { strong } from "./strong";
import { stronglifts } from "./stronglifts";
import type { ExchangeLog, Format, FormatId, Loss, Reader, SourceFile } from "./types";

export const FORMATS: Record<FormatId, Format> = { strong, hevy, fitnotes, fitbod };

/** Every app a file can come from. */
export const READERS: Reader[] = [...Object.values(FORMATS), stronglifts, jefit, liftosaur];

/** A place an export can go: which adapter writes the file, and in which unit the place needs it. */
export interface Target {
  format: Format;
  /** Fixed unit; otherwise the one the app shows. */
  unit?: "kg";
}

export const TARGETS = {
  strong: { format: strong },
  // Hevy imports nothing but Strong's export, in kilograms
  hevy: { format: strong, unit: "kg" },
  hevyCsv: { format: hevy },
  fitnotes: { format: fitnotes },
  fitbod: { format: fitbod },
} satisfies Record<string, Target>;

export type TargetId = keyof typeof TARGETS;
export const TARGET_IDS = Object.keys(TARGETS) as TargetId[];

export type ImportErrorCode = "unknownFormat" | "noData";

export class ImportError extends Error {
  constructor(readonly code: ImportErrorCode) {
    super(code);
  }
}

/**
 * Recognises the app an export came from and reads it.
 * @throws ImportError for unknown files and files without sets
 */
export function readTrackerCsv(text: string): { format: Reader; log: ExchangeLog } {
  const rows = parseCsv(text);
  const file: SourceFile = { text, rows, headers: Object.keys(rows[0] ?? {}) };
  const format = READERS.find((candidate) => candidate.detect(file));
  if (!format) {
    throw new ImportError(rows.length === 0 ? "noData" : "unknownFormat");
  }
  const log = format.read(file);
  if (log.workouts.length === 0) {
    throw new ImportError("noData");
  }
  return { format, log };
}

/** What would not survive writing this log in a format, so it can be said beforehand. */
export function lossesOf(log: ExchangeLog, format: Format): Loss[] {
  const { workouts } = log;
  const entries = workouts.flatMap((workout) => workout.exercises);
  const sets = entries.flatMap((entry) => entry.sets);
  const present: Record<Loss, boolean> = {
    supersets: entries.some((entry) => entry.superset !== ""),
    sides: sets.some((set) => set.side !== null),
    exerciseNotes: entries.some((entry) => entry.notes !== ""),
    setNotes: sets.some((set) => set.notes !== ""),
    workoutNotes: workouts.some((workout) => workout.notes !== ""),
    workoutNames: workouts.some((workout) => workout.name !== ""),
    times: workouts.length > 0,
    rpe: sets.some((set) => set.rpe !== null),
    restTimes: entries.some((entry) => Boolean(entry.restSeconds)) || sets.some((set) => Boolean(set.restSeconds)),
    setTypes: sets.some((set) => ["partial", "myo", "backoff"].includes(set.type)),
    dropSets: sets.some((set) => set.type === "drop" || set.type === "failure"),
    warmups: sets.some((set) => set.type === "warmup"),
    calories: sets.some((set) => typeof set.calories === "number"),
    cardioExtras: sets.some((set) => CARDIO_FIELDS.some((field) => typeof set[field] === "number")),
  };
  return format.cannot.filter((loss) => present[loss]);
}
