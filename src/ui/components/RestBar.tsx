import { useInterval } from "@neyu703/react-lib";
import { useEffect, useRef, useState } from "react";
import { OVERTIME_MS, restClock, startsRest } from "../../core/rest";
import { formatClock } from "../../core/units";
import type { RestTimer } from "../../core/types";
import { useMessages } from "../../i18n";
import { scheduleAlarm } from "../../features/alarm/alarm";
import { useAppDispatch, useAppSelector } from "../../store";
import { editorSlice, uiSlice } from "../../store/slices";

const TICK_MS = 250;
/** A rest that ended longer ago (app was closed) is not announced. */
const LATE_MS = 5000;

/** Current time, refreshed while something on screen counts. */
export function useNow(active: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (active) {
      setNow(Date.now());
    }
  }, [active]);
  useInterval(() => setNow(Date.now()), active ? TICK_MS : null);
  return now;
}

/** Speaks the start and end of a pause and ends it with the alarm; mounted once, so it also works while the workout is minimised. */
export function RestWatcher() {
  const dispatch = useAppDispatch();
  const rest = useAppSelector((state) => state.editor.rest);
  const settings = useAppSelector((state) => state.settings);
  const { over, started } = useMessages().rest;
  // A pause that was already running when the app started is not news
  const seen = useRef(rest);
  useEffect(() => {
    if (startsRest(seen.current, rest)) {
      dispatch(uiSlice.actions.uiChanged({ announcement: started(formatClock(rest!.totalSeconds)) }));
    }
    seen.current = rest;
  }, [rest, started, dispatch]);
  useEffect(() => {
    if (!rest) {
      return undefined;
    }
    const stop = () => dispatch(editorSlice.actions.restStopped());
    const cancel = scheduleAlarm(settings, rest.endsAt, () => {
      if (Date.now() - rest.endsAt < LATE_MS) {
        dispatch(uiSlice.actions.uiChanged({ announcement: over }));
      }
      if (!settings.restOvertime) {
        stop();
      }
    });
    const last = setTimeout(stop, Math.max(0, rest.endsAt + OVERTIME_MS - Date.now()));
    return () => {
      cancel();
      clearTimeout(last);
    };
  }, [rest, settings, over, dispatch]);
  return null;
}

/** Controls of the running rest, shown while its line in the set list is out of sight. */
export function RestBar() {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const rest = useAppSelector((state) => state.editor.rest);
  const covered = useAppSelector((state) => state.ui.restInView);
  const now = useNow(rest !== null);
  const wanted = rest !== null && !covered;
  const [last, setLast] = useState<RestTimer | null>(null);
  // Kept while it slides away
  if (wanted && last !== rest) {
    setLast(rest);
  }
  const shown = wanted ? rest : last;
  if (!shown) {
    return null;
  }
  const { left, over, text } = restClock(shown, now);
  return (
    <div
      className={`restBar${wanted ? "" : " restBar--leaving"}`}
      role="timer"
      aria-label={m.rest.label}
      onAnimationEnd={() => !wanted && setLast(null)}
    >
      <div
        className="restBar__progress"
        style={{ transform: `scaleX(${Math.min(1, Math.ceil(left) / shown.totalSeconds)})` }}
      />
      {!over && (
        <button
          type="button"
          className="restBar__button"
          aria-label={m.rest.less}
          onClick={() => dispatch(editorSlice.actions.restAdjusted(-15))}
        >
          −15
        </button>
      )}
      <span className="restBar__time">{text}</span>
      {!over && (
        <button
          type="button"
          className="restBar__button"
          aria-label={m.rest.more}
          onClick={() => dispatch(editorSlice.actions.restAdjusted(15))}
        >
          +15
        </button>
      )}
      <button
        type="button"
        className="restBar__button restBar__button--skip"
        onClick={() => dispatch(editorSlice.actions.restStopped())}
      >
        {over ? m.rest.end : m.rest.skip}
      </button>
    </div>
  );
}
