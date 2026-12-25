import { takeRestorePoint } from "./restorePoints";
import { mergeExercises, type MergeData } from "../core/mergeExercises";
import { runningRecords } from "../core/runningRecords";
import { measured } from "../core/stopwatch";
import { MEASUREMENTS, type SetField, type SetType } from "../data/measurements";
import type { Settings } from "../core/settings";
import { previousSets, sessionsOf } from "../core/stats";
import type { Exercise, SetEntry } from "../core/types";
import { isLoggable, restsAfter } from "../core/workout";
import { unlockSound } from "../platform/sound";
import type { AppDispatch, RootState } from "../store";
import { selectExerciseMap, selectWorkouts, selectWorkoutsFor } from "../store/selectors";
import {
  editorSlice,
  exercisesSlice,
  historySlice,
  settingsSlice,
  templatesSlice,
  uiSlice,
  type Target,
} from "../store/slices";

/** An exercise's own rest wins over the rest of the set type, which wins over the default. */
export const restFor = (settings: Settings, own: number | null, type: SetType): number =>
  own ?? settings.restByType[type] ?? settings.restSeconds;

/** Values for the fields a set still lacks, taken from last time. */
export const filled = (fields: SetField[], set: Partial<SetEntry>, from: SetEntry | null | undefined) =>
  Object.fromEntries(fields.map((field) => [field, set[field] ?? from?.[field] ?? null])) as Partial<SetEntry>;

/**
 * Ticks a set off (or back on) and starts the rest; empty fields are taken from last time.
 * @returns false when values are still missing
 */
/** Ends the running stopwatch and writes what it measured into its set. */
export const stopStopwatch = () => (dispatch: AppDispatch, getState: () => RootState) => {
  const watch = getState().editor.stopwatch;
  if (!watch) {
    return;
  }
  const seconds = measured(watch, Date.now());
  if (seconds > 0) {
    const { entryId, setId } = watch;
    dispatch(editorSlice.actions.setChanged({ target: "workout", entryId, setId, changes: { seconds } }));
  }
  dispatch(editorSlice.actions.stopwatchChanged(null));
};

/** Times one set; a watch already running on another set is stopped first. */
export const startStopwatch = (entryId: string, setId: string, goal: number | null) => (dispatch: AppDispatch) => {
  unlockSound();
  dispatch(stopStopwatch());
  dispatch(editorSlice.actions.stopwatchChanged({ entryId, setId, goal, startedAt: Date.now() }));
};

export const toggleSet =
  (target: Target, entryId: string, setId: string) =>
  (dispatch: AppDispatch, getState: () => RootState): boolean => {
    if (target === "workout" && getState().editor.stopwatch?.setId === setId) {
      dispatch(stopStopwatch());
    }
    const state = getState();
    const entries = state.editor[target]?.exercises ?? [];
    const index = entries.findIndex((entry) => entry.id === entryId);
    const entry = entries[index];
    const position = entry?.sets.findIndex((set) => set.id === setId) ?? -1;
    const set = entry?.sets[position];
    const exercise = entry && selectExerciseMap(state).get(entry.exerciseId);
    if (!entry || !set || !exercise) {
      return false;
    }
    const change = (changes: Partial<SetEntry>) =>
      dispatch(editorSlice.actions.setChanged({ target, entryId, setId, changes }));
    if (set.done) {
      change({ done: false });
      return true;
    }
    const last = previousSets(sessionsOf(selectWorkoutsFor(state, target), exercise.id)[0], entry.sets)[position];
    const values = filled(MEASUREMENTS[exercise.measurement].fields, set, last);
    if (!isLoggable({ ...set, ...values }, exercise.measurement)) {
      return false;
    }
    change({ ...values, done: true, doneAt: Date.now() });
    unlockSound();
    const running = getState().editor.workout;
    if (target === "workout" && state.settings.showRecords && running) {
      const records = runningRecords(running, selectWorkouts(state), exercise.id, exercise.measurement).get(setId);
      if (records) {
        dispatch(uiSlice.actions.uiChanged({ toast: { kind: "record", records } }));
      }
    }
    if (target === "workout" && state.settings.autoRest && restsAfter(entries, index)) {
      const seconds = restFor(state.settings, entry.restSeconds, set.type);
      dispatch(editorSlice.actions.restStarted({ seconds, now: Date.now(), setId }));
    }
    return true;
  };

const applyMerge = (data: MergeData) => (dispatch: AppDispatch) => {
  dispatch(historySlice.actions.saved(data.workouts));
  dispatch(templatesSlice.actions.saved(data.templates));
  dispatch(
    settingsSlice.actions.settingsChanged({
      pinnedNotes: data.pinnedNotes,
      favouriteExercises: data.favouriteExercises,
      goals: data.goals,
    }),
  );
};

/** Replaces an own exercise by another one everywhere and offers to undo that. */
export const mergeExercise = (from: Exercise, into: Exercise) => (dispatch: AppDispatch, getState: () => RootState) => {
  const state = getState();
  const { before, after } = mergeExercises(
    {
      workouts: Object.values(state.history),
      templates: Object.values(state.templates),
      pinnedNotes: state.settings.pinnedNotes,
      favouriteExercises: state.settings.favouriteExercises,
      goals: state.settings.goals,
    },
    from.id,
    into.id,
  );
  dispatch(takeRestorePoint("merge"));
  dispatch(applyMerge(after));
  dispatch(exercisesSlice.actions.removed(from.id));
  dispatch(
    uiSlice.actions.uiChanged({
      exerciseId: into.id,
      toast: { kind: "merged", exercise: from, name: from.name, before },
    }),
  );
};

export const undoMerge = (exercise: Exercise, before: MergeData) => (dispatch: AppDispatch) => {
  dispatch(exercisesSlice.actions.saved([exercise]));
  dispatch(applyMerge(before));
  dispatch(uiSlice.actions.uiChanged({ toast: null, exerciseId: exercise.id }));
};
