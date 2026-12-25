import { BackupError, mergeData, readBackup, writeBackup, type Backup } from "../core/backup";
import { FORMATS, ImportError, readTrackerCsv, writeTrackerCsv } from "../core/formats";
import type { Format, FormatId } from "../core/formats/types";
import type { ImportPlan } from "../core/importing";
import type { AppData } from "../core/types";
import type { Messages } from "../i18n/en";
import { saveFile } from "../platform/files";
import type { AppDispatch, RootState } from "../store";
import { selectExerciseMap } from "../store/selectors";
import { dataLoaded, exercisesSlice, historySlice, settingsSlice } from "../store/slices";

type Thunk<Result> = (dispatch: AppDispatch, getState: () => RootState) => Result;

const dataOf = (state: RootState): AppData => ({
  settings: state.settings,
  workouts: Object.values(state.history),
  templates: Object.values(state.templates),
  customExercises: Object.values(state.exercises),
  body: Object.values(state.body),
});

const today = (): string => new Date().toISOString().slice(0, 10);

export const saveBackup = (): Thunk<Promise<void>> => async (dispatch, getState) => {
  const now = Date.now();
  if (await saveFile(`mighty-backup-${today()}.json`, writeBackup(dataOf(getState()), now), "application/json")) {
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
      (id) => names.get(id)?.name ?? id,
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
    for (const action of dataLoaded(mergeData(dataOf(getState()), backup))) {
      dispatch(action);
    }
    return messages.settings.restoreDone(backup.workouts.length);
  };

/** @returns the message to show */
export const applyImport =
  (plan: ImportPlan, messages: Messages): Thunk<string> =>
  (dispatch) => {
    dispatch(exercisesSlice.actions.saved(plan.exercises));
    dispatch(historySlice.actions.saved([...plan.added, ...plan.completed]));
    return messages.settings.importDone(plan.added.length, plan.exercises.length, plan.completed.length);
  };
