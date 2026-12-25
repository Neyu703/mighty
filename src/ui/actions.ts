import { MEASUREMENTS, type SetField } from "../data/measurements";
import { previousSets, sessionsOf } from "../core/stats";
import type { SetEntry } from "../core/types";
import { isLoggable, restsAfter } from "../core/workout";
import { unlockSound } from "../platform/sound";
import type { AppDispatch, RootState } from "../store";
import { selectExerciseMap, selectWorkouts } from "../store/selectors";
import { editorSlice, type Target } from "../store/slices";

/** Values for the fields a set still lacks, taken from last time. */
export const filled = (fields: SetField[], set: Partial<SetEntry>, from: SetEntry | null | undefined) =>
  Object.fromEntries(fields.map((field) => [field, set[field] ?? from?.[field] ?? null])) as Partial<SetEntry>;

/**
 * Ticks a set off (or back on) and starts the rest; empty fields are taken from last time.
 * @returns false when values are still missing
 */
export const toggleSet =
  (target: Target, entryId: string, setId: string) =>
  (dispatch: AppDispatch, getState: () => RootState): boolean => {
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
    const last = previousSets(sessionsOf(selectWorkouts(state), exercise.id)[0], entry.sets)[position];
    const values = filled(MEASUREMENTS[exercise.measurement].fields, set, last);
    if (!isLoggable({ ...set, ...values }, exercise.measurement)) {
      return false;
    }
    change({ ...values, done: true });
    unlockSound();
    if (restsAfter(entries, index)) {
      const seconds = entry.restSeconds ?? state.settings.restSeconds;
      dispatch(editorSlice.actions.restStarted({ seconds, now: Date.now(), setId }));
    }
    return true;
  };
