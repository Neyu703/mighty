import { newId } from "../core/ids";
import type { RestorePoint, RestoreReason } from "../core/restorePoints";
import type { AppData } from "../core/types";
import type { AppDispatch, RootState } from "../store";
import { dataLoaded, restorePointsSlice } from "../store/slices";

type Thunk = (dispatch: AppDispatch, getState: () => RootState) => void;

export const dataOf = (state: RootState): AppData => ({
  settings: state.settings,
  workouts: Object.values(state.history),
  templates: Object.values(state.templates),
  customExercises: Object.values(state.exercises),
  body: Object.values(state.body),
  programmes: Object.values(state.programmes),
});

export const takeRestorePoint =
  (reason: RestoreReason): Thunk =>
  (dispatch, getState) => {
    const point = { id: newId(), time: Date.now(), reason, data: dataOf(getState()) };
    dispatch(restorePointsSlice.actions.taken(point));
  };

/** Puts the data back as it was; what is there now becomes a restore point itself. */
export const rollBack =
  (point: RestorePoint): Thunk =>
  (dispatch) => {
    dispatch(takeRestorePoint("rollback"));
    for (const action of dataLoaded(point.data)) {
      dispatch(action);
    }
  };
