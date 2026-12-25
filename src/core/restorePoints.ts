/** Snapshots of all data, taken on the device before something that changes much of it at once. */
import type { AppData } from "./types";

export const KEPT_RESTORE_POINTS = 3;

export type RestoreReason = "import" | "restore" | "merge" | "rollback";

export interface RestorePoint {
  id: string;
  /** Epoch milliseconds. */
  time: number;
  reason: RestoreReason;
  data: AppData;
}

/** @returns a new list, newest first, without the ones that are too old to keep */
export const withRestorePoint = (points: RestorePoint[], point: RestorePoint): RestorePoint[] =>
  [point, ...points].slice(0, KEPT_RESTORE_POINTS);
