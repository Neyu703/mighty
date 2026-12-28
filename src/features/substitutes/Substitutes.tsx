import { nextSubstitute } from "../../core/substitutes";
import type { WorkoutExercise } from "../../core/types";
import { useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectExerciseMap } from "../../store/selectors";
import { editorSlice, uiSlice, type Target } from "../../store/slices";
import { Icon } from "../../ui/components/Icon";
import "./substitutes.scss";

interface SubstitutesProps {
  target: Target;
  entry: WorkoutExercise;
  index: number;
}

/** In a template the substitutes by name, in the workout one tap to the next of them. */
export function Substitutes({ target, entry, index }: SubstitutesProps) {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const exercises = useAppSelector(selectExerciseMap);
  const settings = useAppSelector((state) => state.settings);
  const names = (entry.substitutes ?? []).flatMap((id) => exercises.get(id)?.name ?? []);

  if (target === "template") {
    return names.length > 0 && <p className="exercise__target">{m.substitutes.planned(names.join(", "))}</p>;
  }
  const next = target === "workout" ? nextSubstitute(entry, exercises, settings) : null;
  if (!next) {
    return null;
  }
  const swap = () => {
    dispatch(editorSlice.actions.entrySubstituted({ target, entryId: entry.id, exercise: next }));
    dispatch(uiSlice.actions.uiChanged({ toast: { kind: "entryChanged", target, entry, index, change: "replaced" } }));
  };
  return (
    <button type="button" className="button substitute" onClick={swap}>
      <Icon name="swap" />
      <span>{next.id === entry.standsInFor ? m.substitutes.back(next.name) : m.substitutes.taken(next.name)}</span>
    </button>
  );
}

/** Opens the exercise list to choose them. */
export function SubstitutesButton({ entry, onOpened }: { entry: WorkoutExercise; onOpened: () => void }) {
  const m = useMessages();
  const dispatch = useAppDispatch();
  return (
    <button
      type="button"
      className="button"
      onClick={() => {
        dispatch(uiSlice.actions.uiChanged({ picker: "template", substitutesFor: entry.id }));
        onOpened();
      }}
    >
      {m.substitutes.choose}
    </button>
  );
}
