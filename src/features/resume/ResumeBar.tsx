import { useRef } from "react";
import { restClock } from "../../core/rest";
import { formatClock } from "../../core/units";
import { useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { uiSlice } from "../../store/slices";
import { useNow } from "../../ui/components/RestBar";

/** Upward travel that counts as a swipe. */
const SWIPE_PX = 24;

/** The running workout above the tab bar: a tap or a swipe up opens it. */
export function ResumeBar() {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const workout = useAppSelector((state) => state.editor.workout);
  const rest = useAppSelector((state) => state.editor.rest);
  const now = useNow(workout !== null);
  const touched = useRef<number | null>(null);
  if (!workout) {
    return null;
  }
  const open = () => dispatch(uiSlice.actions.uiChanged({ editor: "workout" }));
  const clock = rest && restClock(rest, now);
  return (
    <button
      type="button"
      className="resumeBar"
      onClick={open}
      onPointerDown={(event) => {
        touched.current = event.clientY;
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerUp={(event) => {
        if (touched.current !== null && touched.current - event.clientY > SWIPE_PX) {
          open();
        }
        touched.current = null;
      }}
    >
      <span className="resumeBar__name">{workout.name}</span>
      {clock ? (
        <span className="resumeBar__rest">
          {m.rest.label} – {clock.text}
        </span>
      ) : (
        <span className="resumeBar__time">{formatClock((now - workout.startedAt) / 1000)}</span>
      )}
      {rest && clock && (
        <span
          className="resumeBar__progress"
          style={{ transform: `scaleX(${Math.min(1, Math.ceil(clock.left) / rest.totalSeconds)})` }}
        />
      )}
    </button>
  );
}
