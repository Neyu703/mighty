import { newId } from "../core/ids";
import type { RestorePoint, RestoreReason } from "../core/restorePoints";
import type { AppData } from "../core/types";
import type { AppDispatch, RootState, Thunk } from "../store";
import type { Messages } from "../i18n/en";
import { dataLoaded, restorePointsSlice } from "../store/slices";

export const dataOf = (state: RootState): AppData => ({
  settings: state.settings,
  workouts: Object.values(state.history),
  templates: Object.values(state.templates),
  customExercises: Object.values(state.exercises),
  body: Object.values(state.body),
  programmes: Object.values(state.programmes),
});

/** The action keeping the data as it is now. */
export const restorePointTaken = (state: RootState, reason: RestoreReason) =>
  restorePointsSlice.actions.taken({ id: newId(), time: Date.now(), reason, data: dataOf(state) });

export const takeRestorePoint =
  (reason: RestoreReason) =>
  (dispatch: AppDispatch, getState: () => RootState): void => {
    dispatch(restorePointTaken(getState(), reason));
  };

/**
 * Puts the data back as it was; what is there now becomes a restore point itself.
 * @returns the message to show if nothing could be stored, otherwise null
 */
export const rollBack =
  (point: RestorePoint, messages: Messages): Thunk<Promise<string | null>> =>
  async (_dispatch, getState, storage) => {
    try {
      await storage.commit([restorePointTaken(getState(), "rollback"), ...dataLoaded(point.data)]);
      return null;
    } catch {
      return messages.app.saveError;
    }
  };
