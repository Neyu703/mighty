import { isPicture, type ExercisePicture } from "./exercisePictures";
import type { Gym } from "./gyms";
import { upgradeSettings } from "./settings";
import type { Theme } from "./theme";
import type { AppData, BodyEntry, Exercise, Programme, Settings, Template, Workout } from "./types";

export const BACKUP_VERSION = 3;

export interface Backup extends AppData {
  app: "gym-tracker";
  version: number;
  exportedAt: number;
  /** Own exercise photos, unless switched off. */
  pictures?: ExercisePicture[];
}

export function writeBackup(data: AppData, now: number, pictures: ExercisePicture[] = []): string {
  const backup: Backup = { app: "gym-tracker", version: BACKUP_VERSION, exportedAt: now, ...data };
  if (pictures.length > 0) {
    backup.pictures = pictures;
  }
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
    !isRecordList(backup.programmes ?? [], ["id", "name", "weeks", "sessions"]) ||
    typeof backup.settings !== "object"
  ) {
    throw new BackupError("notBackup");
  }
  // Backups from before version 2 have no body values, before version 3 no programmes
  const pictures = Array.isArray(backup.pictures) ? backup.pictures.filter(isPicture) : [];
  return { ...backup, body: backup.body ?? [], programmes: backup.programmes ?? [], pictures } as Backup;
}

const DAY_MS = 86_400_000;

/**
 * Whether it is time to offer a backup. Counting starts over with each backup and each postponement,
 * and there is nothing to offer without a finished workout since then.
 * @returns the number of workouts not backed up, or null while there is no reason to ask
 */
export function backupDue(settings: Settings, workouts: readonly Workout[], now: number): number | null {
  const { backupWorkouts, backupDays, lastBackupAt, backupPostponedAt } = settings;
  const since = Math.max(lastBackupAt ?? 0, backupPostponedAt ?? 0);
  const times = workouts.map((workout) => workout.endedAt ?? workout.startedAt).filter((time) => time > since);
  if (times.length === 0) {
    return null;
  }
  const manyWorkouts = backupWorkouts > 0 && times.length >= backupWorkouts;
  const longAgo = backupDays > 0 && now - (since || Math.min(...times)) >= backupDays * DAY_MS;
  return manyWorkouts || longAgo ? times.length : null;
}

/** Adds the backup to the current data; entries with the same id are replaced, nothing is removed. */
export function mergeData(current: AppData, incoming: AppData): AppData {
  const merge = <Item extends Workout | Template | Exercise | Theme | BodyEntry | Gym | Programme>(
    first: Item[],
    second: Item[],
  ): Item[] => [...new Map([...first, ...second].map((item) => [item.id, item])).values()];
  const restored = upgradeSettings(incoming.settings, current.settings);
  // Own themes, gyms and pinned notes of both sides survive, like all other collections
  const settings: Settings = {
    ...restored,
    customThemes: merge(current.settings.customThemes, incoming.settings.customThemes ? restored.customThemes : []),
    gyms: merge(current.settings.gyms, incoming.settings.gyms ? restored.gyms : []),
    favouriteExercises: [...new Set([...current.settings.favouriteExercises, ...restored.favouriteExercises])],
    hiddenExercises: [...new Set([...current.settings.hiddenExercises, ...restored.hiddenExercises])],
    goals: { ...current.settings.goals, ...(incoming.settings.goals ? restored.goals : {}) },
    exerciseUnits: {
      ...current.settings.exerciseUnits,
      ...(incoming.settings.exerciseUnits ? restored.exerciseUnits : {}),
    },
    cardioFields: {
      ...current.settings.cardioFields,
      ...(incoming.settings.cardioFields ? restored.cardioFields : {}),
    },
    excludedExercises: [...new Set([...current.settings.excludedExercises, ...restored.excludedExercises])],
    perHandExercises: [...new Set([...current.settings.perHandExercises, ...restored.perHandExercises])],
    pinnedNotes: { ...current.settings.pinnedNotes, ...(incoming.settings.pinnedNotes ? restored.pinnedNotes : {}) },
  };
  return {
    settings,
    workouts: merge(current.workouts, incoming.workouts),
    templates: merge(current.templates, incoming.templates),
    customExercises: merge(current.customExercises, incoming.customExercises),
    body: merge(current.body, incoming.body),
    programmes: merge(current.programmes, incoming.programmes),
  };
}
