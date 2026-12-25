import { useInterval } from "@neyu703/react-lib";
import { useEffect, useState } from "react";
import { formatClock } from "../../core/units";
import type { RestTimer } from "../../core/types";
import { useMessages } from "../../i18n";
import { COUNTDOWN_SECONDS } from "../../data/sounds";
import { signalEnd } from "../../platform/signal";
import { playCountdown } from "../../platform/sound";
import { useAppDispatch, useAppSelector } from "../../store";
import { editorSlice } from "../../store/slices";

const TICK_MS = 250;
/** A timer that ended longer ago (app was closed) is cleared silently. */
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

/** Ends the running rest timer with its signal; mounted once, so it also works while the workout is minimised. */
export function RestWatcher() {
  const dispatch = useAppDispatch();
  const rest = useAppSelector((state) => state.editor.rest);
  const settings = useAppSelector((state) => state.settings);
  const { sound, restSound, restVolume, restCountdown, restFlash } = settings;
  useEffect(() => {
    if (!rest) {
      return undefined;
    }
    const left = rest.endsAt - Date.now();
    const timers = [
      setTimeout(
        () => {
          if (Date.now() - rest.endsAt < LATE_MS) {
            signalEnd({ sound, restSound, restVolume, restFlash });
          }
          dispatch(editorSlice.actions.restStopped());
        },
        Math.max(0, left),
      ),
    ];
    for (let second = 1; sound && restCountdown && second <= COUNTDOWN_SECONDS; second++) {
      if (left > second * 1000) {
        timers.push(setTimeout(() => playCountdown(restVolume), left - second * 1000));
      }
    }
    return () => timers.forEach(clearTimeout);
  }, [rest, sound, restSound, restVolume, restCountdown, restFlash, dispatch]);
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
  const left = Math.max(0, Math.ceil((shown.endsAt - now) / 1000));
  return (
    <div
      className={`restBar${wanted ? "" : " restBar--leaving"}`}
      role="timer"
      aria-label={m.rest.label}
      onAnimationEnd={() => !wanted && setLast(null)}
    >
      <div className="restBar__progress" style={{ transform: `scaleX(${Math.min(1, left / shown.totalSeconds)})` }} />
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
