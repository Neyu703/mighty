import { useState } from "react";
import { restClock } from "../../core/rest";
import { formatClock } from "../../core/units";
import { useMessages } from "../../i18n";
import { unlockSound } from "../../platform/sound";
import { useAppDispatch, useAppSelector } from "../../store";
import { editorSlice } from "../../store/slices";
import { resumeWorkout } from "../actions";
import { Icon } from "./Icon";
import { DurationDialog } from "./NumberField";
import { Prompt } from "./Prompt";
import { useWorkoutNow } from "./RestBar";

const STEP = 15;
const PRESETS = [60, 90, 120, 180, 300];
const RADIUS = 54;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** The pause in the top bar of a workout: shows the countdown and opens it large, or starts one. */
export function RestTimerButton() {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const rest = useAppSelector((state) => state.editor.rest);
  const now = useWorkoutNow(rest !== null);
  const [open, setOpen] = useState(false);
  const [typing, setTyping] = useState(false);
  const { left, over, text: time } = rest ? restClock(rest, now) : { left: 0, over: false, text: "" };
  const start = (seconds: number) => {
    unlockSound();
    dispatch(resumeWorkout());
    dispatch(editorSlice.actions.restStarted({ seconds, now: Date.now() }));
  };

  return (
    <>
      <button
        type="button"
        className={`restButton${rest ? " restButton--running" : ""}`}
        aria-label={rest ? `${m.rest.label} ${time}` : m.rest.label}
        title={rest ? `${m.rest.label} ${time}` : m.rest.label}
        onClick={() => setOpen(true)}
      >
        {rest ? time : <Icon name="timer" />}
      </button>
      {open && (
        <Prompt title={m.rest.label} onClose={() => setOpen(false)}>
          {rest ? (
            <>
              <div className="restRing" role="timer" aria-label={m.rest.label}>
                <svg viewBox="0 0 120 120" aria-hidden="true">
                  <circle className="restRing__track" cx="60" cy="60" r={RADIUS} />
                  <circle
                    className="restRing__left"
                    cx="60"
                    cy="60"
                    r={RADIUS}
                    strokeDasharray={CIRCUMFERENCE}
                    strokeDashoffset={CIRCUMFERENCE * (1 - Math.min(1, left / rest.totalSeconds))}
                  />
                </svg>
                <span className="restRing__time">{time}</span>
                <span className="restRing__total">{formatClock(rest.totalSeconds)}</span>
              </div>
              {!over && (
                <div className="prompt__pair">
                  <button
                    type="button"
                    className="button"
                    aria-label={m.rest.less}
                    onClick={() => dispatch(editorSlice.actions.restAdjusted(-STEP))}
                  >
                    −{STEP}
                  </button>
                  <button
                    type="button"
                    className="button"
                    aria-label={m.rest.more}
                    onClick={() => dispatch(editorSlice.actions.restAdjusted(STEP))}
                  >
                    +{STEP}
                  </button>
                </div>
              )}
              <button type="button" className="button" onClick={() => dispatch(editorSlice.actions.restStopped())}>
                {over ? m.rest.end : m.rest.skip}
              </button>
            </>
          ) : (
            <>
              <div className="chips chips--center">
                {PRESETS.map((seconds) => (
                  <button key={seconds} type="button" className="chip" onClick={() => start(seconds)}>
                    {formatClock(seconds)}
                  </button>
                ))}
              </div>
              <button type="button" className="button" onClick={() => setTyping(true)}>
                {m.rest.exact}
              </button>
            </>
          )}
          <button type="button" className="button button--primary" onClick={() => setOpen(false)}>
            {m.common.done}
          </button>
        </Prompt>
      )}
      {typing && (
        <DurationDialog
          title={m.rest.label}
          value={null}
          onClose={() => setTyping(false)}
          onSubmit={(seconds) => seconds && start(seconds)}
        />
      )}
    </>
  );
}
