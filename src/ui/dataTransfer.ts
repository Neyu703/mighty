import { BackupError, mergeData, readBackup, writeBackup } from "../core/backup";
import { buildImport, ImportError, readStrongCsv, writeStrongCsv, type StrongFile } from "../core/strong";
import type { AppData } from "../core/types";
import type { Messages } from "../i18n/en";
import { saveFile } from "../platform/files";
import type { AppDispatch, RootState } from "../store";
import { selectExerciseMap, selectExercises } from "../store/selectors";
import { dataLoaded, exercisesSlice, historySlice, settingsSlice } from "../store/slices";

type Thunk<Result> = (dispatch: AppDispatch, getState: () => RootState) => Result;

const dataOf = (state: RootState): AppData => ({
  settings: state.settings,
  workouts: Object.values(state.history),
  templates: Object.values(state.templates),
  customExercises: Object.values(state.exercises),
});

const today = (): string => new Date().toISOString().slice(0, 10);

export const saveBackup = (): Thunk<Promise<void>> => async (dispatch, getState) => {
  const now = Date.now();
  if (await saveFile(`mighty-backup-${today()}.json`, writeBackup(dataOf(getState()), now), "application/json")) {
    dispatch(settingsSlice.actions.settingsChanged({ lastBackupAt: now }));
  }
};

export const exportCsv = (): Thunk<Promise<void>> => async (_dispatch, getState) => {
  const state = getState();
  const names = selectExerciseMap(state);
  const csv = writeStrongCsv(Object.values(state.history), (id) => names.get(id)?.name ?? id, state.settings.unit);
  await saveFile(`mighty-${today()}.csv`, csv, "text/csv");
};

/** @returns the message to show */
export const restoreBackup =
  (text: string, messages: Messages): Thunk<string> =>
  (dispatch, getState) => {
    try {
      const backup = readBackup(text);
      for (const action of dataLoaded(mergeData(dataOf(getState()), backup))) {
        dispatch(action);
      }
      return messages.settings.restoreDone(backup.workouts.length);
    } catch (error) {
      return messages.settings.errors[error instanceof BackupError ? error.code : "unreadable"];
    }
  };

/** @returns the parsed file, or the message to show when it cannot be imported */
export function openStrongFile(text: string, messages: Messages): StrongFile | string {
  try {
    return readStrongCsv(text);
  } catch (error) {
    return messages.settings.errors[error instanceof ImportError ? error.code : "unreadable"];
  }
}

export const importStrong =
  (file: StrongFile, unit: "kg" | "lb", messages: Messages): Thunk<string> =>
  (dispatch, getState) => {
    const state = getState();
    const result = buildImport(file, unit, selectExercises(state), Object.values(state.history));
    dispatch(exercisesSlice.actions.saved(result.exercises));
    dispatch(historySlice.actions.saved(result.workouts));
    return messages.settings.importDone(result.workouts.length, result.exercises.length, result.skipped);
  };
