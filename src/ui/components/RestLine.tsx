import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { restClock } from "../../core/rest";
import type { SetEntry } from "../../core/types";
import { formatClock } from "../../core/units";
import { useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { editorSlice, uiSlice, type Target } from "../../store/slices";
import { changeRest } from "../actions";
import { DurationDialog } from "./NumberField";
import { useWorkoutNow } from "./RestBar";

const STEP = 15;
const PRESETS = [60, 90, 120, 180, 300];

interface RestLineProps {
  target: Target;
  entryId: string;
  set: SetEntry;
  /** Position of the set, counted from 1. */
  number: number;
  seconds: number;
  open: boolean;
  onToggle: () => void;
}

/** The pause after a set: its length or running countdown. A tap changes exactly this pause. */
export function RestLine({ target, entryId, set, number, seconds, open, onToggle }: RestLineProps) {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const rest = useAppSelector((state) =>
    target === "workout" && state.editor.rest?.setId === set.id ? state.editor.rest : null,
  );
  const fallback = useAppSelector((state) => state.settings.restSeconds);
  const [typing, setTyping] = useState(false);
  const change = (value: number | null, all = false) => dispatch(changeRest(target, entryId, set.id, value, all));
  const running = rest !== null;
  const now = useWorkoutNow(running);
  const ref = useRef<HTMLButtonElement>(null);
  const clock = rest && restClock(rest, now);
  const shown = clock ? clock.text : formatClock(seconds);
  const gone = rest && clock ? 1 - Math.min(1, clock.left / rest.totalSeconds) : 0;

  // Set before the first paint, so the bar at the bottom does not flash up next to this line
  useLayoutEffect(() => {
    if (!running) {
      return undefined;
    }
    dispatch(uiSlice.actions.uiChanged({ restInView: true }));
    return () => {
      dispatch(uiSlice.actions.uiChanged({ restInView: false }));
    };
  }, [running, dispatch]);
  useEffect(() => {
    if (!running) {
      return undefined;
    }
    const observer = new IntersectionObserver(
      (lines) => dispatch(uiSlice.actions.uiChanged({ restInView: lines.at(-1)!.intersectionRatio > 0.6 })),
      { threshold: [0, 0.6, 1] },
    );
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, [running, dispatch]);
  return (
    <>
      <div className={`restSlot${rest ? " restSlot--running" : ""}`}>
        <button
          ref={ref}
          type="button"
          className={`restLine${rest ? " restLine--running" : set.done ? " restLine--done" : ""}`}
          aria-label={m.rest.change(shown, number)}
          aria-expanded={open}
          onClick={onToggle}
        >
          <span className="restLine__time" {...(rest && { role: "timer", "aria-label": m.rest.label })}>
            {shown}
          </span>
          {rest && (
            <span
              className="restLine__fill"
              style={{ clipPath: `inset(0 ${gone * 100}% 0 0)` }}
              data-time={shown}
              aria-hidden="true"
            />
          )}
        </button>
        <div className={`restEdit${open ? " restEdit--open" : ""}`} inert={!open}>
          <div className="restEdit__clip">
            <div className="restEdit__panel" role="group" aria-label={m.rest.after(number)}>
              <div className="restEdit__step">
                <button
                  type="button"
                  className="chip"
                  aria-label={m.rest.less}
                  disabled={seconds === 0}
                  onClick={() => change(Math.max(0, seconds - STEP))}
                >
                  −{STEP}
                </button>
                <button
                  type="button"
                  className="restEdit__value"
                  aria-label={m.rest.exact}
                  onClick={() => setTyping(true)}
                >
                  {formatClock(seconds)}
                </button>
                <button type="button" className="chip" aria-label={m.rest.more} onClick={() => change(seconds + STEP)}>
                  +{STEP}
                </button>
              </div>
              <div className="restEdit__presets">
                {PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className="chip"
                    aria-pressed={preset === seconds}
                    onClick={() => change(preset)}
                  >
                    {formatClock(preset)}
                  </button>
                ))}
              </div>
              <div className="restEdit__actions">
                <button type="button" className="button button--quiet" onClick={() => change(seconds, true)}>
                  {m.rest.all}
                </button>
                <button type="button" className="button button--quiet" onClick={() => change(null)}>
                  {m.editor.restDefault}
                </button>
                {rest ? (
                  <button
                    type="button"
                    className="button button--quiet"
                    onClick={() => {
                      dispatch(editorSlice.actions.restStopped());
                      onToggle();
                    }}
                  >
                    {clock?.over ? m.rest.end : m.rest.skip}
                  </button>
                ) : (
                  <button type="button" className="button button--quiet" onClick={onToggle}>
                    {m.common.done}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
      {typing && (
        <DurationDialog
          title={m.rest.after(number)}
          value={seconds}
          clearLabel={`${m.editor.restDefault} (${formatClock(fallback)})`}
          onClose={() => setTyping(false)}
          onSubmit={(value) => change(value)}
        />
      )}
    </>
  );
}
