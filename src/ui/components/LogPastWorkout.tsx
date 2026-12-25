import { useState } from "react";
import { createWorkout } from "../../core/workout";
import { withTime } from "../../core/workoutTime";
import { useMessages } from "../../i18n";
import { useAppDispatch } from "../../store";
import { editorSlice, uiSlice } from "../../store/slices";
import { TimeDialog } from "./TimeDialog";

const DAY_MS = 86_400_000;
const USUAL_MINUTES = 60;

/** Enters a workout that was done without the phone. */
export function LogPastWorkout() {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const [asking, setAsking] = useState(false);

  const open = (startedAt: number, minutes: number) => {
    const workout = withTime(createWorkout(m.workoutTime.defaultName, startedAt), startedAt, minutes);
    dispatch(editorSlice.actions.pastOpened(workout));
    dispatch(uiSlice.actions.uiChanged({ editor: "past" }));
    setAsking(false);
  };

  return (
    <>
      <button type="button" className="button button--quiet" onClick={() => setAsking(true)}>
        {m.workoutTime.log}
      </button>
      {asking && (
        <TimeDialog
          title={m.workoutTime.log}
          confirm={m.workoutTime.next}
          startedAt={Date.now() - DAY_MS}
          minutes={USUAL_MINUTES}
          onConfirm={open}
          onClose={() => setAsking(false)}
        />
      )}
    </>
  );
}
