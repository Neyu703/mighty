import { flushSync } from "react-dom";
import { MEASUREMENTS, type SetField } from "../../data/measurements";
import type { Exercise, WorkoutExercise } from "../../core/types";
import { formatClock } from "../../core/units";
import { RackField } from "../../features/racks/RackField";
import { SubstitutesButton } from "../../features/substitutes/Substitutes";
import { SchemeField } from "../../features/suggest/SchemeField";
import { TargetFields } from "../../features/targets/TargetFields";
import { TrainingMaxField } from "../../features/trainingMax/TrainingMaxField";
import { WarmupButton } from "../../features/warmup/WarmupButton";
import { useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { editorSlice, uiSlice, type Target } from "../../store/slices";
import { Group } from "../../shared/ui/Group";
import { NumberField } from "./NumberField";
import { Prompt } from "./Prompt";

interface ExerciseMenuProps {
  target: Target;
  entry: WorkoutExercise;
  exercise: Exercise;
  anchor: HTMLElement | null;
  first: boolean;
  last: boolean;
  /** Whether the next exercise is in the same superset. */
  linkedBelow: boolean;
  onClose: () => void;
  onAddNote: () => void;
  onPin: () => void;
  onInterval: () => void;
  onRemove: () => void;
}

/** Everything that acts on the whole exercise: replace, warm-up, notes, superset, order, targets, removal. */
export function ExerciseMenu({
  target,
  entry,
  exercise,
  anchor,
  first,
  last,
  linkedBelow,
  onClose,
  onAddNote,
  onPin,
  onInterval,
  onRemove,
}: ExerciseMenuProps) {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const settings = useAppSelector((state) => state.settings);
  const ref = { target, entryId: entry.id };
  const fields: SetField[] = MEASUREMENTS[exercise.measurement].fields;
  const reps = fields.includes("reps");

  /** Slides the blocks to their new places where the browser can. */
  const move = (by: -1 | 1) => {
    const apply = () => dispatch(editorSlice.actions.entryMoved({ ...ref, by }));
    if (document.startViewTransition) {
      onClose();
      document.startViewTransition(() => flushSync(apply));
    } else {
      apply();
    }
  };

  return (
    <Prompt anchor={anchor} title={exercise.name} onClose={onClose}>
      <button
        type="button"
        className="button"
        onClick={() => {
          dispatch(uiSlice.actions.uiChanged({ picker: target, replacing: entry.id }));
          onClose();
        }}
      >
        {m.editor.replace}
      </button>
      {target === "template" && <SubstitutesButton entry={entry} onOpened={onClose} />}
      <WarmupButton target={target} entryId={entry.id} exercise={exercise} sets={entry.sets} onAdded={onClose} />
      {!entry.notes && (
        <button
          type="button"
          className="button"
          onClick={() => {
            onAddNote();
            onClose();
          }}
        >
          {m.editor.addNote}
        </button>
      )}
      <button
        type="button"
        className="button"
        onClick={() => {
          onPin();
          onClose();
        }}
      >
        {m.editor.pinnedNote}
      </button>
      {(linkedBelow || !last) && (
        <button
          type="button"
          className="button"
          onClick={() => {
            dispatch(editorSlice.actions.supersetToggled(ref));
            onClose();
          }}
        >
          {linkedBelow ? m.editor.unlinkSuperset : m.editor.superset}
        </button>
      )}
      <div className="prompt__pair">
        <button type="button" className="button" disabled={first} onClick={() => move(-1)}>
          {m.editor.moveUp}
        </button>
        <button type="button" className="button" disabled={last} onClick={() => move(1)}>
          {m.editor.moveDown}
        </button>
      </div>
      <Group title={m.editor.targetsAndTimers} folded>
        {exercise.measurement === "weightReps" && <TrainingMaxField exerciseId={exercise.id} />}
        <RackField exercise={exercise} />
        {settings.suggestions && <SchemeField exerciseId={exercise.id} />}
        <NumberField
          stacked
          label={m.editor.rest}
          kind="duration"
          value={entry.restSeconds}
          unset={`${m.editor.restDefault} (${formatClock(settings.restSeconds)})`}
          clearLabel={m.editor.restDefault}
          onChange={(restSeconds) => dispatch(editorSlice.actions.entryChanged({ ...ref, changes: { restSeconds } }))}
        />
        {target === "template" && (
          <TargetFields
            targets={entry}
            reps={reps}
            onChange={(changes) => dispatch(editorSlice.actions.entryChanged({ ...ref, changes }))}
          />
        )}
        {target === "workout" && (
          <button
            type="button"
            className="button"
            onClick={() => {
              onInterval();
              onClose();
            }}
          >
            {m.interval.title}
          </button>
        )}
      </Group>
      <button type="button" className="button button--danger" onClick={onRemove}>
        {m.editor.removeExercise}
      </button>
      <button type="button" className="button button--primary" onClick={onClose}>
        {m.common.done}
      </button>
    </Prompt>
  );
}
