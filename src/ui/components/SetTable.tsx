import { useEffect, useRef, useState } from "react";
import { MEASUREMENTS, type SetField } from "../../data/measurements";
import { repsToRecord, runningRecords } from "../../core/runningRecords";
import { setNumbers } from "../../core/sides";
import { previousSets, sessionsOf } from "../../core/stats";
import { repTarget } from "../../core/targets";
import type { Exercise, SetEntry, WorkoutExercise } from "../../core/types";
import { useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectFieldsOf, selectUnitOf, selectWorkouts, selectWorkoutsFor } from "../../store/selectors";
import { uiSlice, type Target } from "../../store/slices";
import { filled } from "../actions";
import { fieldLabel } from "../setValues";
import { Icon } from "./Icon";
import { SetRow, type SetColumns } from "./SetRow";

interface SetTableProps {
  target: Target;
  entry: WorkoutExercise;
  exercise: Exercise;
  /** Id of the set that is collapsing before it is removed. */
  leaving: string[];
  onOpenMenu: (setId: string, anchor: HTMLElement) => void;
  onRemove: (set: SetEntry) => void;
  onChange: (set: SetEntry, changes: Partial<SetEntry>, keep?: boolean) => void;
}

/** The sets of one exercise under their column titles, and the warning when a tick is refused. */
export function SetTable({ target, entry, exercise, leaving, onOpenMenu, onRemove, onChange }: SetTableProps) {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const settings = useAppSelector((state) => state.settings);
  const unit = useAppSelector(selectUnitOf)(exercise.id);
  const fieldsOf = useAppSelector(selectFieldsOf);
  const workouts = useAppSelector(selectWorkouts);
  const earlier = useAppSelector((state) => selectWorkoutsFor(state, target));
  const running = useAppSelector((state) => state.editor.workout);
  const timing = useAppSelector((state) => state.editor.stopwatch?.setId);
  const [shaken, setShaken] = useState<string | null>(null);
  const [restOpen, setRestOpen] = useState<string | null>(null);
  // Sets that are there when the screen opens must not animate
  const settled = useRef(false);
  useEffect(() => {
    settled.current = true;
  }, []);

  const fields: SetField[] = MEASUREMENTS[exercise.measurement].fields;
  const previous = previousSets(sessionsOf(earlier, exercise.id)[0], entry.sets);
  const records =
    target === "workout" && running && settings.showRecords
      ? runningRecords(running, workouts, exercise.id, exercise.measurement)
      : undefined;
  const nextAt = entry.sets.findIndex((set) => !set.done);
  const next = entry.sets[nextAt];
  // Counted with what a tick would log: values not typed yet are the ones of last time
  const reach =
    records && running && next
      ? repsToRecord(
          { ...next, ...filled(fields, next, previous[nextAt]) },
          running,
          workouts,
          exercise.id,
          exercise.measurement,
        )
      : null;
  const numbers = setNumbers(entry.sets);
  // Only the set that is up next offers the stopwatch, plus the one it is running on
  const timed =
    target === "workout" && fields.includes("seconds") ? entry.sets.find((set) => !set.done)?.id : undefined;

  const columns: SetColumns = {
    fields,
    extras: fieldsOf(exercise.id, exercise.measurement).slice(fields.length),
    unit,
    reps: fields.includes("reps") ? repTarget(entry) : null,
    label: (field) => fieldLabel(field, exercise.measurement, unit, m),
  };

  return (
    <>
      <div
        className={`sets sets--${fields.length}${target === "template" ? " sets--template" : ""}${settings.showPrevious ? "" : " sets--noPrevious"}`}
      >
        <div className="sets__row sets__row--head" aria-hidden="true">
          <span>{m.editor.set}</span>
          {settings.showPrevious && <span>{m.editor.previous}</span>}
          {fields.map((field) => (
            <span key={field}>{columns.label(field)}</span>
          ))}
          {target !== "template" && (
            <span>
              <Icon name="check" />
            </span>
          )}
        </div>
        {entry.sets.map((set, position) => (
          <SetRow
            key={set.id}
            target={target}
            entry={entry}
            set={set}
            position={position}
            mark={set.type === "normal" ? String(numbers[position]) : m.editor.typeMarks[set.type]}
            last={previous[position]}
            record={records?.has(set.id) ?? false}
            reach={position === nextAt ? reach : null}
            columns={columns}
            appear={settled.current}
            leaving={leaving.includes(set.id)}
            timed={set.id === timed || set.id === timing}
            shaken={shaken === set.id}
            onShakeEnd={() => setShaken(null)}
            onMissing={() => setShaken(set.id)}
            restOpen={restOpen === set.id}
            onToggleRest={() => {
              dispatch(uiSlice.actions.uiChanged({ field: null }));
              setRestOpen(restOpen === set.id ? null : set.id);
            }}
            onOpenMenu={(anchor) => onOpenMenu(set.id, anchor)}
            onRemove={() => onRemove(set)}
            onChange={onChange}
          />
        ))}
      </div>
      {shaken && (
        <p className="exercise__warning" role="alert">
          {m.editor.missing}
        </p>
      )}
    </>
  );
}
