import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { RestTimer, SetEntry } from "../../core/types";
import { formatClock } from "../../core/units";
import { useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { editorSlice, uiSlice, type Target } from "../../store/slices";
import { changeRest } from "../actions";
import { NumberDialog } from "./NumberDialog";
import { useNow } from "./RestBar";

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
  return (
    <>
      {rest ? (
        <Running rest={rest} open={open} onToggle={onToggle} />
      ) : (
        <button
          type="button"
          className={`restLine${set.done ? " restLine--done" : ""}`}
          aria-label={m.rest.change(formatClock(seconds))}
          aria-expanded={open}
          onClick={onToggle}
        >
          <span className="restLine__time">{formatClock(seconds)}</span>
        </button>
      )}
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
                  {m.rest.skip}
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
      {typing && (
        <NumberDialog
          title={m.rest.after(number)}
          kind="duration"
          value={seconds}
          clearLabel={`${m.editor.restDefault} (${formatClock(fallback)})`}
          onClose={() => setTyping(false)}
          onSubmit={(value) => change(value)}
        />
      )}
    </>
  );
}

function Running({ rest, open, onToggle }: { rest: RestTimer; open: boolean; onToggle: () => void }) {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const now = useNow(true);
  const ref = useRef<HTMLButtonElement>(null);
  const left = formatClock(Math.max(0, Math.ceil((rest.endsAt - now) / 1000)));

  // Set before the first paint, so the bar at the bottom does not flash up next to this line
  useLayoutEffect(() => {
    dispatch(uiSlice.actions.uiChanged({ restInView: true }));
    return () => {
      dispatch(uiSlice.actions.uiChanged({ restInView: false }));
    };
  }, [dispatch]);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (lines) => dispatch(uiSlice.actions.uiChanged({ restInView: lines.at(-1)!.intersectionRatio > 0.6 })),
      { threshold: [0, 0.6, 1] },
    );
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, [dispatch]);

  return (
    <button
      ref={ref}
      type="button"
      className="restLine restLine--running"
      aria-label={m.rest.change(left)}
      aria-expanded={open}
      onClick={onToggle}
    >
      {/* Only the fill starts over when the pause changes, so the line itself does not blink */}
      <Fill key={`${rest.endsAt}-${rest.totalSeconds}`} rest={rest} />
      <span className="restLine__time" role="timer" aria-label={m.rest.label}>
        {left}
      </span>
    </button>
  );
}

function Fill({ rest }: { rest: RestTimer }) {
  // Fixed at mount: the CSS animation runs on its own from there, without repainting per tick
  const [elapsed] = useState(() => rest.totalSeconds - (rest.endsAt - Date.now()) / 1000);
  return (
    <span
      className="restLine__fill"
      style={{ animationDuration: `${rest.totalSeconds}s`, animationDelay: `${-elapsed}s` }}
    />
  );
}
