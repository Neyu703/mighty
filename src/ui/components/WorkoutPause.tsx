import { trainedMs } from "../../core/pauses";
import { formatClock } from "../../core/units";
import { useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectPaused } from "../../store/selectors";
import { editorSlice } from "../../store/slices";
import { resumeWorkout } from "../actions";
import { Icon } from "./Icon";
import { useWorkoutNow } from "./RestBar";

const useToggle = () => {
  const dispatch = useAppDispatch();
  const paused = useAppSelector(selectPaused);
  const toggle = () => dispatch(paused ? resumeWorkout() : editorSlice.actions.workoutPaused(Date.now()));
  return { paused, toggle };
};

/**
 * The clock of the running workout; a tap stops it and lets it go on. It ticks on its own, because whatever
 * holds the time is drawn again several times a second.
 */
export function WorkoutClock() {
  const m = useMessages();
  const workout = useAppSelector((state) => state.editor.workout);
  const now = useWorkoutNow(true);
  const { paused, toggle } = useToggle();
  const time = workout ? formatClock(trainedMs(workout, now) / 1000) : "";
  const label = paused ? m.pause.end : m.pause.start;
  return (
    <button
      type="button"
      className={`workoutClock${paused ? " workoutClock--paused" : ""}`}
      aria-label={`${time}, ${label}`}
      title={label}
      onClick={toggle}
    >
      {time}
      <Icon name={paused ? "play" : "pause"} />
    </button>
  );
}

/** Says that everything stands still, in the place of the rest. */
export function PauseBar() {
  const m = useMessages();
  const { toggle } = useToggle();
  return (
    <div className="restBar restBar--paused">
      <span className="restBar__time" role="status">
        {m.pause.paused}
      </span>
      <button type="button" className="button button--primary button--small" onClick={toggle}>
        <Icon name="play" />
        {m.pause.resume}
      </button>
    </div>
  );
}
