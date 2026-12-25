import { fileName } from "../core/exerciseNames";
import { BackupError, mergeData, readBackup, writeBackup, type Backup } from "../core/backup";
import { ImportError, readTrackerCsv, TARGETS, type Target, type TargetId } from "../core/formats";
import { exchangeOf } from "../core/formats/exchange";
import type { ExchangeLog } from "../core/formats/types";
import type { ImportPlan } from "../core/importing";
import type { Messages } from "../i18n/en";
import { saveFile } from "../platform/files";
import type { AppDispatch, RootState } from "../store";
import { selectExerciseMap } from "../store/selectors";
import { dataOf, takeRestorePoint } from "./restorePoints";
import { dataLoaded, exercisesSlice, historySlice, picturesSlice, settingsSlice } from "../store/slices";

type Thunk<Result> = (dispatch: AppDispatch, getState: () => RootState) => Result;

const today = (): string => new Date().toISOString().slice(0, 10);

function backupText(state: RootState, now: number): string {
  const pictures = state.settings.backupPictures ? Object.values(state.pictures) : [];
  return writeBackup(dataOf(state), now, pictures);
}

export const saveBackup = (): Thunk<Promise<void>> => async (dispatch, getState) => {
  const now = Date.now();
  if (await saveFile(`mighty-backup-${today()}.json`, backupText(getState(), now), "application/json")) {
    dispatch(settingsSlice.actions.settingsChanged({ lastBackupAt: now }));
  }
};

/** The stored workouts as the given target would receive them. */
export function logFor(state: RootState, targetId: TargetId): ExchangeLog {
  const target: Target = TARGETS[targetId];
  const names = selectExerciseMap(state);
  return exchangeOf(
    Object.values(state.history),
    (id) => {
      const exercise = names.get(id);
      return exercise ? fileName(exercise) : id;
    },
    target.unit ?? state.settings.unit,
  );
}

export const exportCsv =
  (targetId: TargetId): Thunk<Promise<void>> =>
  async (_dispatch, getState) => {
    const csv = TARGETS[targetId].format.write(logFor(getState(), targetId));
    await saveFile(`mighty-${targetId}-${today()}.csv`, csv, "text/csv");
  };

/** A recognised file waiting for confirmation, or the message saying why it cannot be read. */
export type OpenedFile =
  | { kind: "backup"; backup: Backup }
  | ({ kind: "tracker" } & ReturnType<typeof readTrackerCsv>)
  | { kind: "error"; message: string };

export function openFile(text: string, messages: Messages): OpenedFile {
  try {
    return text.trimStart().startsWith("{")
      ? { kind: "backup", backup: readBackup(text) }
      : { kind: "tracker", ...readTrackerCsv(text) };
  } catch (error) {
    const known = error instanceof BackupError || error instanceof ImportError;
    return { kind: "error", message: messages.settings.errors[known ? error.code : "unreadable"] };
  }
}

/** @returns the message to show */
export const restoreBackup =
  (backup: Backup, messages: Messages): Thunk<string> =>
  (dispatch, getState) => {
    dispatch(takeRestorePoint("restore"));
    for (const action of dataLoaded(mergeData(dataOf(getState()), backup))) {
      dispatch(action);
    }
    dispatch(picturesSlice.actions.saved(backup.pictures ?? []));
    return messages.settings.restoreDone(backup.workouts.length);
  };

/** @returns the message to show */
export const applyImport =
  (plan: ImportPlan, messages: Messages): Thunk<string> =>
  (dispatch) => {
    dispatch(takeRestorePoint("import"));
    dispatch(exercisesSlice.actions.saved(plan.exercises));
    dispatch(historySlice.actions.saved([...plan.added, ...plan.completed]));
    return messages.settings.importDone(plan.added.length, plan.exercises.length, plan.completed.length);
  };
