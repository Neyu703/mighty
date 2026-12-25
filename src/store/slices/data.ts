import type { AppData } from "../../core/types";
import { settingsSlice } from "./settings";
import { historySlice, templatesSlice, exercisesSlice, bodySlice, programmesSlice } from "./collections";

export const dataLoaded = (data: AppData) => [
  settingsSlice.actions.settingsChanged(data.settings),
  historySlice.actions.replaced(data.workouts),
  templatesSlice.actions.replaced(data.templates),
  exercisesSlice.actions.replaced(data.customExercises),
  bodySlice.actions.replaced(data.body),
  // Restore points taken by an earlier version have none
  programmesSlice.actions.replaced(data.programmes ?? []),
];
