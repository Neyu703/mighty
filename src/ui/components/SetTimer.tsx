import { useEffect, useRef } from "react";
import { pausedSince } from "../../core/pauses";
import { msUntilEnd, shownSeconds } from "../../core/stopwatch";
import type { SetEntry } from "../../core/types";
import { formatClock } from "../../core/units";
import { useMessages } from "../../i18n";
import { scheduleAlarm } from "../../features/alarm/alarm";
import { useAppDispatch, useAppSelector } from "../../store";
import { editorSlice, uiSlice } from "../../store/slices";
import { startStopwatch, stopStopwatch } from "../actions";
import { Icon } from "./Icon";
import { useWorkoutNow } from "./RestBar";

/** Ends a countdown when its time is up; mounted once, so it also works while the workout is minimised. */
export function StopwatchWatcher() {
  const dispatch = useAppDispatch();
  const watch = useAppSelector((state) => state.editor.stopwatch);
  const paused = useAppSelector((state) => pausedSince(state.editor.workout) !== null);
  const settings = useAppSelector((state) => state.settings);
  const over = useMessages().timer.over;
  useEffect(() => {
    const wait = watch && !paused ? msUntilEnd(watch, Date.now()) : null;
    return wait === null
      ? undefined
      : scheduleAlarm(settings, Date.now() + wait, () => {
          dispatch(uiSlice.actions.uiChanged({ announcement: over }));
          dispatch(stopStopwatch());
        });
  }, [watch, paused, settings, over, dispatch]);
  return null;
}

interface SetTimerProps {
  entryId: string;
  set: SetEntry;
}

/** Start button under a timed set, which turns into the running time with stop and cancel. */
export function SetTimer({ entryId, set }: SetTimerProps) {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const watch = useAppSelector((state) => (state.editor.stopwatch?.setId === set.id ? state.editor.stopwatch : null));
  const now = useWorkoutNow(watch !== null);
  // Start and stop replace each other, which would drop the focus
  const pressed = useRef(false);
  const takeFocus = (button: HTMLButtonElement | null) => {
    if (button && pressed.current) {
      pressed.current = false;
      button.focus({ preventScroll: true });
    }
  };
  if (!watch) {
    return (
      <button
        ref={takeFocus}
        type="button"
        className="setTimer setTimer--start"
        onClick={() => {
          pressed.current = true;
          dispatch(startStopwatch(entryId, set.id, set.seconds || null));
        }}
      >
        <Icon name="timer" />
        {set.seconds ? m.timer.countDown(formatClock(set.seconds)) : m.timer.countUp}
      </button>
    );
  }
  return (
    <div className="setTimer" role="timer" aria-label={m.timer.label}>
      <span className="setTimer__time">{formatClock(shownSeconds(watch, now))}</span>
      <button
        ref={takeFocus}
        type="button"
        className="button button--primary button--small"
        onClick={() => {
          pressed.current = true;
          dispatch(stopStopwatch());
        }}
      >
        {m.timer.stop}
      </button>
      <button
        type="button"
        className="button button--quiet button--small"
        onClick={() => {
          pressed.current = true;
          dispatch(editorSlice.actions.stopwatchChanged(null));
        }}
      >
        {m.common.cancel}
      </button>
    </div>
  );
}
