import { useState } from "react";
import { sessionsOf } from "../../core/stats";
import { useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectWorkouts } from "../../store/selectors";
import { editorSlice, uiSlice, type Target } from "../../store/slices";
import { ExerciseList } from "../components/ExerciseList";
import { Sheet } from "../components/Sheet";

export function Picker({ target }: { target: Target }) {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const workouts = useAppSelector(selectWorkouts);
  const [selected, setSelected] = useState<string[]>([]);
  const close = () => dispatch(uiSlice.actions.uiChanged({ picker: null }));
  const add = () => {
    const previous = selected.map((id) => sessionsOf(workouts, id)[0]?.sets ?? []);
    dispatch(editorSlice.actions.exercisesAdded({ target, exerciseIds: selected, previous }));
    close();
  };
  return (
    <Sheet
      title={m.editor.addExercise}
      onClose={close}
      closeIcon="close"
      closeLabel={m.common.cancel}
      footer={
        <button type="button" className="button button--primary" disabled={selected.length === 0} onClick={add}>
          {m.exercises.addSelected(selected.length)}
        </button>
      }
    >
      <ExerciseList
        selected={selected}
        onPick={({ id }) =>
          setSelected((list) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]))
        }
      />
    </Sheet>
  );
}
