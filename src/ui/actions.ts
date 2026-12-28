import { restsAfterSide } from "../core/sides";
import { takeRestorePoint } from "./restorePoints";
import { mergeExercises, type MergeData } from "../core/mergeExercises";
import { pausedSince } from "../core/pauses";
import { restClock } from "../core/rest";
import { runningRecords } from "../core/runningRecords";
import { measured } from "../core/stopwatch";
import { type SetField } from "../data/measurements";
import { previousSets, sessionsOf } from "../core/stats";
import type { Exercise, SetEntry } from "../core/types";
import { isLoggable, nextInSuperset, restOf, restsAfter } from "../core/workout";
import { unlockSound } from "../platform/sound";
import type { AppDispatch, RootState } from "../store";
import { selectExerciseMap, selectWorkouts, selectWorkoutsFor, selectFieldsOf } from "../store/selectors";
import {
  editorSlice,
  exercisesSlice,
  historySlice,
  settingsSlice,
  templatesSlice,
  uiSlice,
  type Target,
} from "../store/slices";

/** Values for the fields a set still lacks, taken from last time. */
export const filled = (fields: SetField[], set: Partial<SetEntry>, from: SetEntry | null | undefined) =>
  Object.fromEntries(fields.map((field) => [field, set[field] ?? from?.[field] ?? null])) as Partial<SetEntry>;

/**
 * Ticks a set off (or back on) and starts the rest; empty fields are taken from last time.
 * @returns false when values are still missing
 */
/** Lets a paused workout go on; whatever is started or ticked off does that too. */
export const resumeWorkout = () => (dispatch: AppDispatch) => {
  dispatch(editorSlice.actions.workoutResumed(Date.now()));
};

/** Ends the running stopwatch and writes what it measured into its set. */
export const stopStopwatch = () => (dispatch: AppDispatch, getState: () => RootState) => {
  const watch = getState().editor.stopwatch;
  if (!watch) {
    return;
  }
  const seconds = measured(watch, pausedSince(getState().editor.workout) ?? Date.now());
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
  dispatch(resumeWorkout());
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
      dispatch(editorSlice.actions.setChanged({ target, entryId, setId, changes, keep: set.weight === null }));
    if (set.done) {
      change({ done: false });
      return true;
    }
    const last = previousSets(sessionsOf(selectWorkoutsFor(state, target), exercise.id)[0], entry.sets)[position];
    const values = filled(selectFieldsOf(state)(exercise.id, exercise.measurement), set, last);
    if (!isLoggable({ ...set, ...values }, exercise.measurement)) {
      return false;
    }
    if (target === "workout") {
      dispatch(resumeWorkout());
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
    const { rest } = getState().editor;
    const next = nextInSuperset(entries, index);
    if (target === "workout" && state.settings.supersetJump && next) {
      dispatch(uiSlice.actions.uiChanged({ jump: { entryId: next.id, at: Date.now() } }));
    }
    if (
      target === "workout" &&
      state.settings.autoRest &&
      restsAfter(entries, index) &&
      restsAfterSide(entry.sets, position, state.settings.restEachSide)
    ) {
      const seconds = restOf(state.settings, entry.restSeconds, set);
      dispatch(editorSlice.actions.restStarted({ seconds, now: Date.now(), setId }));
    } else if (target === "workout" && rest && restClock(rest, Date.now()).over) {
      // Without a pause of its own, the set still ends the one that counts on
      dispatch(editorSlice.actions.restStopped());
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
      excludedExercises: data.excludedExercises,
      goals: data.goals,
      exerciseUnits: data.exerciseUnits,
      cardioFields: data.cardioFields,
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
      excludedExercises: state.settings.excludedExercises,
      goals: state.settings.goals,
      exerciseUnits: state.settings.exerciseUnits,
      cardioFields: state.settings.cardioFields,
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

/**
 * Changes the pause after one set, or after all sets of the exercise. A running pause follows,
 * keeping the time that already passed.
 */
export const changeRest =
  (target: Target, entryId: string, setId: string, seconds: number | null, all = false) =>
  (dispatch: AppDispatch, getState: () => RootState) => {
    dispatch(
      all
        ? editorSlice.actions.restForAll({ target, entryId, seconds })
        : editorSlice.actions.setChanged({ target, entryId, setId, changes: { restSeconds: seconds } }),
    );
    const { editor, settings } = getState();
    const rest = editor.rest;
    const entry = editor[target]?.exercises.find((item) => item.id === entryId);
    const set = entry?.sets.find((item) => item.id === rest?.setId);
    if (target !== "workout" || !rest || !entry || !set) {
      return;
    }
    const total = restOf(settings, entry.restSeconds, set);
    dispatch(
      total > 0 ? editorSlice.actions.restAdjusted(total - rest.totalSeconds) : editorSlice.actions.restStopped(),
    );
  };
