import { combineReducers, configureStore } from "@reduxjs/toolkit";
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

export const createAppStore = () =>
  configureStore({
    reducer: rootReducer,
    middleware: (defaults) => defaults({ serializableCheck: false, immutableCheck: false }),
  });

export type AppStore = ReturnType<typeof createAppStore>;
export type AppDispatch = AppStore["dispatch"];

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
