import { useState } from "react";
import { canMerge, mergeExercises, usesExercise } from "../../core/mergeExercises";
import type { Exercise } from "../../core/types";
import { useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { mergeExercise } from "../actions";
import { ExerciseList } from "./ExerciseList";
import { Prompt } from "./Prompt";
import { Sheet } from "./Sheet";

/** Button on an own exercise that moves its history into another one, after a preview. */
export function MergeExercise({ exercise }: { exercise: Exercise }) {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const history = useAppSelector((state) => state.history);
  const busy = useAppSelector((state) =>
    [state.editor.workout, state.editor.template, state.editor.past].some(
      (document) => document && usesExercise(document, exercise.id),
    ),
  );
  const [picking, setPicking] = useState(false);
  const [into, setInto] = useState<Exercise | null>(null);
  const count = mergeExercises(
    {
      workouts: Object.values(history),
      templates: [],
      pinnedNotes: {},
      favouriteExercises: [],
      excludedExercises: [],
      goals: {},
      exerciseUnits: {},
      cardioFields: {},
    },
    exercise.id,
    into?.id ?? "",
  ).after.workouts.length;

  return (
    <>
      <button type="button" className="button" disabled={busy} onClick={() => setPicking(true)}>
        {m.merge.button}
      </button>
      {busy && <p className="hint">{m.merge.busy}</p>}
      {picking && (
        <Sheet title={m.merge.pick} onClose={() => setPicking(false)} closeIcon="close" closeLabel={m.common.cancel}>
          <p className="hint">{m.merge.sameKind}</p>
          <ExerciseList only={(other) => canMerge(exercise, other)} onPick={setInto} />
          {into && (
            <Prompt
              title={m.merge.title(exercise.name, into.name)}
              body={m.merge.preview(count, exercise.name)}
              onClose={() => setInto(null)}
            >
              <button
                type="button"
                className="button button--primary"
                onClick={() => dispatch(mergeExercise(exercise, into))}
              >
                {m.merge.confirm}
              </button>
              <button type="button" className="button" onClick={() => setInto(null)}>
                {m.common.cancel}
              </button>
            </Prompt>
          )}
        </Sheet>
      )}
    </>
  );
}
