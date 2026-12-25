import { useEffect } from "react";
import { msUntilEnd, shownSeconds } from "../../core/stopwatch";
import type { SetEntry } from "../../core/types";
import { formatClock } from "../../core/units";
import { useMessages } from "../../i18n";
import { scheduleAlarm } from "../../features/alarm/alarm";
import { useAppDispatch, useAppSelector } from "../../store";
import { editorSlice } from "../../store/slices";
import { startStopwatch, stopStopwatch } from "../actions";
import { Icon } from "./Icon";
import { useNow } from "./RestBar";

/** Ends a countdown when its time is up; mounted once, so it also works while the workout is minimised. */
export function StopwatchWatcher() {
  const dispatch = useAppDispatch();
  const watch = useAppSelector((state) => state.editor.stopwatch);
  const settings = useAppSelector((state) => state.settings);
  useEffect(() => {
    const wait = watch ? msUntilEnd(watch, Date.now()) : null;
    return wait === null ? undefined : scheduleAlarm(settings, Date.now() + wait, () => dispatch(stopStopwatch()));
  }, [watch, settings, dispatch]);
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
  const now = useNow(watch !== null);
  if (!watch) {
    return (
      <button
        type="button"
        className="setTimer setTimer--start"
        onClick={() => dispatch(startStopwatch(entryId, set.id, set.seconds || null))}
      >
        <Icon name="timer" />
        {set.seconds ? m.timer.countDown(formatClock(set.seconds)) : m.timer.countUp}
      </button>
    );
  }
  return (
    <div className="setTimer" role="timer" aria-label={m.timer.label}>
      <span className="setTimer__time">{formatClock(shownSeconds(watch, now))}</span>
      <button type="button" className="button button--primary button--small" onClick={() => dispatch(stopStopwatch())}>
        {m.timer.stop}
      </button>
      <button
        type="button"
        className="button button--quiet button--small"
        onClick={() => dispatch(editorSlice.actions.stopwatchChanged(null))}
      >
        {m.common.cancel}
      </button>
    </div>
  );
}
