import type { Gym } from "./gyms";
import { upgradeSettings } from "./settings";
import type { Theme } from "./theme";
import type { AppData, BodyEntry, Exercise, Settings, Template, Workout } from "./types";

export const BACKUP_VERSION = 2;

export interface Backup extends AppData {
  app: "gym-tracker";
  version: number;
  exportedAt: number;
}

export function writeBackup(data: AppData, now: number): string {
  const backup: Backup = { app: "gym-tracker", version: BACKUP_VERSION, exportedAt: now, ...data };
  return JSON.stringify(backup);
}

export class BackupError extends Error {
  constructor(readonly code: "notBackup" | "tooNew") {
    super(code);
  }
}

function isRecordList(value: unknown, keys: string[]): boolean {
  return (
    Array.isArray(value) &&
    value.every((item) => typeof item === "object" && item !== null && keys.every((key) => key in item))
  );
}

/**
 * Parses and checks a backup file.
 * @throws BackupError for foreign files and backups of a newer app version
 */
export function readBackup(text: string): Backup {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new BackupError("notBackup");
  }
  const backup = parsed as Partial<Backup> | null;
  if (backup?.app !== "gym-tracker" || typeof backup.version !== "number") {
    throw new BackupError("notBackup");
  }
  if (backup.version > BACKUP_VERSION) {
    throw new BackupError("tooNew");
  }
  if (
    !isRecordList(backup.workouts, ["id", "startedAt", "exercises"]) ||
    !isRecordList(backup.templates, ["id", "name", "exercises"]) ||
    !isRecordList(backup.customExercises, ["id", "name", "measurement"]) ||
    !isRecordList(backup.body ?? [], ["id", "kind", "time", "value"]) ||
    typeof backup.settings !== "object"
  ) {
    throw new BackupError("notBackup");
  }
  // Backups from before version 2 have no body values
  return { ...backup, body: backup.body ?? [] } as Backup;
}

/** Adds the backup to the current data; entries with the same id are replaced, nothing is removed. */
export function mergeData(current: AppData, incoming: AppData): AppData {
  const merge = <Item extends Workout | Template | Exercise | Theme | BodyEntry | Gym>(
    first: Item[],
    second: Item[],
  ): Item[] => [...new Map([...first, ...second].map((item) => [item.id, item])).values()];
  const restored = upgradeSettings(incoming.settings, current.settings);
  // Own themes, gyms and pinned notes of both sides survive, like all other collections
  const settings: Settings = {
    ...restored,
    customThemes: merge(current.settings.customThemes, incoming.settings.customThemes ? restored.customThemes : []),
    gyms: merge(current.settings.gyms, incoming.settings.gyms ? restored.gyms : []),
    pinnedNotes: { ...current.settings.pinnedNotes, ...(incoming.settings.pinnedNotes ? restored.pinnedNotes : {}) },
  };
  return {
    settings,
    workouts: merge(current.workouts, incoming.workouts),
    templates: merge(current.templates, incoming.templates),
    customExercises: merge(current.customExercises, incoming.customExercises),
    body: merge(current.body, incoming.body),
  };
}
