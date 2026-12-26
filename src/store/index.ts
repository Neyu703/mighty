import { combineReducers, configureStore, createAction, type UnknownAction } from "@reduxjs/toolkit";
import { useDispatch, useSelector } from "react-redux";
import {
  bodySlice,
  photosSlice,
  picturesSlice,
  editorSlice,
  exercisesSlice,
  historySlice,
  programmesSlice,
  restorePointsSlice,
  settingsSlice,
  templatesSlice,
  uiSlice,
} from "./slices";

const rootReducer = combineReducers({
  settings: settingsSlice.reducer,
  history: historySlice.reducer,
  templates: templatesSlice.reducer,
  exercises: exercisesSlice.reducer,
  body: bodySlice.reducer,
  photos: photosSlice.reducer,
  pictures: picturesSlice.reducer,
  programmes: programmesSlice.reducer,
  editor: editorSlice.reducer,
  restorePoints: restorePointsSlice.reducer,
  ui: uiSlice.reducer,
});

export type RootState = ReturnType<typeof rootReducer>;

/** Several changes applied as one, so that they are stored in one transaction. */
export const batched = createAction<UnknownAction[]>("batched");

export const reduce = (state: RootState | undefined, action: UnknownAction): RootState =>
  batched.match(action) ? action.payload.reduce(rootReducer, state!) : rootReducer(state, action);

/** What thunks get to store changes that belong together. */
export interface Storage {
  /** Applies the actions once they are stored, all or none; rejects and changes nothing if that fails. */
  commit(actions: UnknownAction[]): Promise<void>;
}

export const createAppStore = () => {
  // Without a database there is nothing to wait for; connectDatabase puts its own in place
  const storage: Storage = {
    commit: async (actions) => {
      store.dispatch(batched(actions));
    },
  };
  const store = configureStore({
    reducer: reduce,
    middleware: (defaults) =>
      defaults({ thunk: { extraArgument: storage }, serializableCheck: false, immutableCheck: false }),
  });
  return Object.assign(store, { storage });
};

export type AppStore = ReturnType<typeof createAppStore>;
export type AppDispatch = AppStore["dispatch"];
export type Thunk<Result> = (dispatch: AppDispatch, getState: () => RootState, storage: Storage) => Result;

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
