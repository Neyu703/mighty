import type { ProgrammeSlot, Template } from "../core/types";
import { createWorkout } from "../core/workout";
import type { Messages } from "../i18n/en";
import type { AppDispatch } from "../store";
import { editorSlice, uiSlice } from "../store/slices";
import { unlockSound } from "../platform/sound";

/**
 * Starts a workout, or opens the running one and says why nothing new was started.
 * @param shortened the template was cut down, so it is not to be updated from this workout
 */
export const startWorkout =
  (messages: Messages, template?: Template, programme?: ProgrammeSlot, shortened?: boolean) =>
  (dispatch: AppDispatch, getState: () => { editor: { workout: unknown } }) => {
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
    const workout = createWorkout(messages.start.defaultName[part], now, template);
    dispatch(
      editorSlice.actions.workoutStarted({
        ...workout,
        ...(programme && { programme }),
        ...(shortened && { shortened }),
      }),
    );
    dispatch(uiSlice.actions.uiChanged({ editor: "workout", historyId: null, toast: null }));
  };
