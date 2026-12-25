import { volumeHint } from "../../core/suggest/volume";
import type { WorkoutExercise } from "../../core/types";
import { useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectExerciseMap, selectWorkouts } from "../../store/selectors";
import { editorSlice } from "../../store/slices";

/** Offers one set more or less, with the reason; nothing changes without the tap. */
export function VolumeHint({ entry }: { entry: WorkoutExercise }) {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const asked = useAppSelector((state) => state.settings.volumeFeedback);
  const entries = useAppSelector((state) => state.editor.workout?.exercises);
  // A block already says how many sets this week has
  const planned = useAppSelector((state) => state.editor.workout?.programme?.target !== undefined);
  const exercises = useAppSelector(selectExerciseMap);
  const workouts = useAppSelector(selectWorkouts);
  const index = entries?.findIndex((item) => item.id === entry.id) ?? -1;
  if (!asked || planned || !entries || index < 0) {
    return null;
  }
  const hint = volumeHint({ entries, index, exerciseOf: (id) => exercises.get(id), workouts });
  const spare = entry.sets.findLast((set) => !set.done && set.type !== "warmup");
  if (!hint || (hint.change < 0 && !spare)) {
    return null;
  }
  const ref = { target: "workout" as const, entryId: entry.id };

  return (
    <div className="suggestion">
      <p>
        <strong>{hint.change > 0 ? m.feedback.more : m.feedback.fewer}</strong>
        <small>{m.feedback.reasons[hint.reason](m.muscles[hint.muscle])}</small>
      </p>
      <button
        type="button"
        className="chip"
        onClick={() =>
          dispatch(
            hint.change > 0
              ? editorSlice.actions.setAdded(ref)
              : editorSlice.actions.setRemoved({ ...ref, setId: spare!.id }),
          )
        }
      >
        {m.editor.use}
      </button>
    </div>
  );
}
