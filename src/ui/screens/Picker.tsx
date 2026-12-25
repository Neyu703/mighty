import { nextPair } from "../../core/sides";
import { useState } from "react";
import { sessionsOf } from "../../core/stats";
import { useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectExerciseMap, selectWorkoutsFor } from "../../store/selectors";
import { editorSlice, uiSlice, type Target } from "../../store/slices";
import { ExerciseList } from "../components/ExerciseList";
import { Sheet } from "../components/Sheet";

export function Picker({ target }: { target: Target }) {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const exerciseMap = useAppSelector(selectExerciseMap);
  const workouts = useAppSelector((state) => selectWorkoutsFor(state, target));
  const [selected, setSelected] = useState<string[]>([]);
  const replacing = useAppSelector((state) => state.ui.replacing);
  const entries = useAppSelector((state) => state.editor[target]?.exercises);
  const replacedId = entries?.find((entry) => entry.id === replacing)?.exerciseId;
  const replaced = useAppSelector((state) => selectExerciseMap(state).get(replacedId ?? ""));
  const close = () => dispatch(uiSlice.actions.uiChanged({ picker: null, replacing: null }));
  const replace = (exerciseId: string) => {
    const index = entries?.findIndex((entry) => entry.id === replacing) ?? -1;
    const entry = entries?.[index];
    close();
    if (entry) {
      dispatch(editorSlice.actions.entryReplaced({ target, entryId: entry.id, exerciseId }));
      dispatch(
        uiSlice.actions.uiChanged({ toast: { kind: "entryChanged", target, entry, index, change: "replaced" } }),
      );
    }
  };
  const add = () => {
    // Without history, an exercise logged per side starts with one pair
    const previous = selected.map(
      (id) => sessionsOf(workouts, id)[0]?.sets ?? (exerciseMap.get(id)?.unilateral ? nextPair([]) : []),
    );
    dispatch(editorSlice.actions.exercisesAdded({ target, exerciseIds: selected, previous }));
    close();
  };
  return (
    <Sheet
      title={replacing ? m.editor.replace : m.editor.addExercise}
      onClose={close}
      closeIcon="close"
      closeLabel={m.common.cancel}
      footer={
        !replacing && (
          <button type="button" className="button button--primary" disabled={selected.length === 0} onClick={add}>
            {m.exercises.addSelected(selected.length)}
          </button>
        )
      }
    >
      <ExerciseList
        selected={replacing ? undefined : selected}
        similarTo={replaced}
        onPick={({ id }) =>
          replacing
            ? replace(id)
            : setSelected((list) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]))
        }
      />
    </Sheet>
  );
}
