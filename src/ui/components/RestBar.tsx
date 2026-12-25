import { useEffect, useState } from "react";
import { formatClock } from "../../core/units";
import { useMessages } from "../../i18n";
import { beep } from "../../platform/sound";
import { useAppDispatch, useAppSelector } from "../../store";
import { editorSlice } from "../../store/slices";

const TICK_MS = 250;
/** A timer that ended longer ago (app was closed) is cleared silently. */
const LATE_MS = 5000;

/** Current time, refreshed while something on screen counts. */
export function useNow(active: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) {
      return undefined;
    }
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(timer);
  }, [active]);
  return now;
}

/** Ends the running rest timer and beeps; mounted once, so it also works while the workout is minimised. */
export function RestWatcher() {
  const dispatch = useAppDispatch();
  const rest = useAppSelector((state) => state.editor.rest);
  const sound = useAppSelector((state) => state.settings.sound);
  useEffect(() => {
    if (!rest) {
      return undefined;
    }
    const timer = setTimeout(
      () => {
        if (sound && Date.now() - rest.endsAt < LATE_MS) {
          beep();
        }
        dispatch(editorSlice.actions.restStopped());
      },
      Math.max(0, rest.endsAt - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [rest, sound, dispatch]);
  return null;
}

export function RestBar() {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const rest = useAppSelector((state) => state.editor.rest);
  const now = useNow(rest !== null);
  if (!rest) {
    return null;
  }
  const left = Math.max(0, Math.ceil((rest.endsAt - now) / 1000));
  return (
    <div className="restBar" role="timer" aria-label={m.rest.label}>
      <div className="restBar__progress" style={{ transform: `scaleX(${Math.min(1, left / rest.totalSeconds)})` }} />
      <button
        type="button"
        className="restBar__button"
        aria-label={m.rest.less}
        onClick={() => dispatch(editorSlice.actions.restAdjusted(-15))}
      >
        −15
      </button>
      <span className="restBar__time">{formatClock(left)}</span>
      <button
        type="button"
        className="restBar__button"
        aria-label={m.rest.more}
        onClick={() => dispatch(editorSlice.actions.restAdjusted(15))}
      >
        +15
      </button>
      <button
        type="button"
        className="restBar__button restBar__button--skip"
        onClick={() => dispatch(editorSlice.actions.restStopped())}
      >
        {m.rest.skip}
      </button>
    </div>
  );
}
