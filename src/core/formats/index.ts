import { CARDIO_FIELDS } from "../../data/measurements";
import { parseCsv } from "../csv";
import type { Workout } from "../types";
import { fitbod } from "./fitbod";
import { fitnotes } from "./fitnotes";
import { hevy } from "./hevy";
import { baseName } from "./shared";
import { strong } from "./strong";
import type { Format, FormatId, Loss, ParsedFile } from "./types";

/** A further tracker is added by writing its definition and listing it here. */
export const FORMATS: Record<FormatId, Format> = { strong, hevy, fitnotes, fitbod };

export type ImportErrorCode = "unknownFormat" | "noData";

export class ImportError extends Error {
  constructor(readonly code: ImportErrorCode) {
    super(code);
  }
}

/**
 * Recognises the app a CSV came from and reads it.
 * @throws ImportError for unknown files and files without sets
 */
export function readTrackerCsv(text: string): ParsedFile & { format: Format } {
  const rows = parseCsv(text);
  const headers = Object.keys(rows[0] ?? {}).map(baseName);
  const format = Object.values(FORMATS).find((candidate) => candidate.detect(headers));
  if (!format) {
    throw new ImportError(rows.length === 0 ? "noData" : "unknownFormat");
  }
  const file = format.read(rows);
  if (file.sets.length === 0) {
    throw new ImportError("noData");
  }
  return { ...file, format };
}

/** What would not survive an export of these workouts, so it can be said beforehand. */
export function lossesOf(workouts: Workout[], format: Format): Loss[] {
  const entries = workouts.flatMap((workout) => workout.exercises);
  const sets = entries.flatMap((entry) => entry.sets);
  const present: Record<Loss, boolean> = {
    supersets: entries.some((entry) => entry.supersetId !== null),
    sides: sets.some((set) => set.side !== null),
    exerciseNotes: entries.some((entry) => entry.notes !== ""),
    setNotes: sets.some((set) => set.notes !== ""),
    restTimes: entries.some((entry) => Boolean(entry.restSeconds)) || sets.some((set) => Boolean(set.restSeconds)),
    setTypes: sets.some((set) => set.type === "partial" || set.type === "myo"),
    cardioExtras: sets.some((set) => CARDIO_FIELDS.some((field) => typeof set[field] === "number")),
  };
  return (format.writer?.cannot ?? []).filter((loss) => present[loss]);
}

export function writeTrackerCsv(
  format: Format & Required<Pick<Format, "writer">>,
  workouts: Workout[],
  ...rest: [(exerciseId: string) => string, "kg" | "lb"]
): string {
  return format.writer.write(
    [...workouts].sort((first, second) => first.startedAt - second.startedAt),
    ...rest,
  );
}
