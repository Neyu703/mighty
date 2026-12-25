import { fileName } from "../core/exerciseNames";
import { BackupError, mergeData, readBackup, writeBackup, type Backup } from "../core/backup";
import { FORMATS, ImportError, readTrackerCsv, writeTrackerCsv } from "../core/formats";
import type { Format, FormatId } from "../core/formats/types";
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

export const exportCsv =
  (formatId: FormatId): Thunk<Promise<void>> =>
  async (_dispatch, getState) => {
    const state = getState();
    const names = selectExerciseMap(state);
    const format = FORMATS[formatId] as Format & Required<Pick<Format, "writer">>;
    const csv = writeTrackerCsv(
      format,
      Object.values(state.history),
      (id) => {
        const exercise = names.get(id);
        return exercise ? fileName(exercise) : id;
      },
      state.settings.unit,
    );
    await saveFile(`mighty-${formatId}-${today()}.csv`, csv, "text/csv");
  };

/** A recognised file waiting for confirmation, or the message saying why it cannot be read. */
export type OpenedFile =
  | { kind: "backup"; backup: Backup }
  | { kind: "tracker"; file: ReturnType<typeof readTrackerCsv> }
  | { kind: "error"; message: string };

export function openFile(text: string, messages: Messages): OpenedFile {
  try {
    return text.trimStart().startsWith("{")
      ? { kind: "backup", backup: readBackup(text) }
      : { kind: "tracker", file: readTrackerCsv(text) };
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
