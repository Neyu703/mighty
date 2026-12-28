import type { ProgrammeSlot, Template } from "../core/types";
import { loadsOf } from "../core/racks";
import { percentWeight, withPercentages } from "../core/trainingMax";
import { createWorkout } from "../core/workout";
import type { Messages } from "../i18n/en";
import type { AppDispatch, RootState } from "../store";
import { selectExerciseMap, selectUnitOf } from "../store/selectors";
import { editorSlice, uiSlice } from "../store/slices";
import { unlockSound } from "../platform/sound";

/**
 * Starts a workout, or opens the running one and says why nothing new was started.
 * @param shortened the template was cut down, so it is not to be updated from this workout
 */
export const startWorkout =
  (messages: Messages, template?: Template, programme?: ProgrammeSlot, shortened?: boolean) =>
  (dispatch: AppDispatch, getState: () => RootState) => {
    unlockSound();
    if (getState().editor.workout) {
      dispatch(
        uiSlice.actions.uiChanged({
          editor: "workout",
          toast: { kind: "message", text: messages.start.replaceRunning },
        }),
      );
      return;
    }
    const now = Date.now();
    const hour = new Date(now).getHours();
    const part = hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";
    const state = getState();
    const { settings } = state;
    const workout = withPercentages(
      createWorkout(messages.start.defaultName[part], now, template),
      settings.trainingMaxes,
      (exerciseId, max, percent) => {
        const exercise = selectExerciseMap(state).get(exerciseId);
        if (!exercise) {
          return null;
        }
        const unit = selectUnitOf(state)(exerciseId);
        return percentWeight({ max, percent, unit, ...loadsOf(exercise, unit, settings) });
      },
    );
    dispatch(
      editorSlice.actions.workoutStarted({
        ...workout,
        ...(programme && { programme }),
        ...(shortened && { shortened }),
      }),
    );
    dispatch(uiSlice.actions.uiChanged({ editor: "workout", historyId: null, toast: null }));
  };
