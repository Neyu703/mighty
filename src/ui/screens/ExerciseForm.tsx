import { useState } from "react";
import { MEASUREMENT_IDS, type Measurement } from "../../data/measurements";
import { EQUIPMENT, MUSCLES, type Equipment, type Muscle } from "../../data/muscles";
import { newId } from "../../core/ids";
import type { Exercise } from "../../core/types";
import { useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectExercises } from "../../store/selectors";
import { exercisesSlice, uiSlice } from "../../store/slices";
import { Sheet } from "../components/Sheet";

/** Creates an own exercise or changes any exercise, including how it is tracked. */
export function ExerciseForm({ id, name }: { id: string | null; name: string }) {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const exercises = useAppSelector(selectExercises);
  const [draft, setDraft] = useState<Exercise>(
    () =>
      exercises.find((exercise) => exercise.id === id) ?? {
        id: newId(),
        name,
        equipment: "other",
        measurement: "weightReps",
        primary: [],
        secondary: [],
        unilateral: false,
      },
  );
  const [error, setError] = useState("");
  const [range, setRange] = useState<string[]>(() => draft.repRange?.map(String) ?? ["", ""]);
  const close = () => dispatch(uiSlice.actions.uiChanged({ form: null }));
  const update = (changes: Partial<Exercise>) => {
    setError("");
    setDraft((current) => ({ ...current, ...changes }));
  };

  const save = () => {
    const trimmed = draft.name.trim();
    const taken = exercises.some((item) => item.id !== draft.id && item.name.toLowerCase() === trimmed.toLowerCase());
    if (!trimmed || taken) {
      setError(taken ? m.exercises.nameTaken : m.exercises.nameMissing);
      return;
    }
    const [low, high] = range.map((text) => Number.parseInt(text, 10));
    const repRange: Exercise["repRange"] = low! > 0 && high! >= low! ? [low!, high!] : undefined;
    dispatch(exercisesSlice.actions.saved([{ ...draft, name: trimmed, repRange }]));
    close();
  };

  const muscleChips = (field: "primary" | "secondary") => (
    <fieldset className="fieldset">
      <legend>{m.exercises[field]}</legend>
      <div className="chips">
        {MUSCLES.map((muscle: Muscle) => (
          <button
            key={muscle}
            type="button"
            className="chip"
            aria-pressed={draft[field].includes(muscle)}
            onClick={() => {
              const other = field === "primary" ? "secondary" : "primary";
              update({
                [field]: draft[field].includes(muscle)
                  ? draft[field].filter((item) => item !== muscle)
                  : [...draft[field], muscle],
                [other]: draft[other].filter((item) => item !== muscle),
              });
            }}
          >
            {m.muscles[muscle]}
          </button>
        ))}
      </div>
    </fieldset>
  );

  return (
    <Sheet
      title={id ? m.exercises.editTitle : m.exercises.create}
      onClose={close}
      closeIcon="close"
      closeLabel={m.common.cancel}
      action={
        <button type="button" className="button button--primary button--small" onClick={save}>
          {m.common.save}
        </button>
      }
    >
      <label className="field">
        <span>{m.exercises.name}</span>
        <input
          className="textInput"
          value={draft.name}
          aria-invalid={error !== ""}
          onChange={(event) => update({ name: event.target.value })}
        />
      </label>
      {error && (
        <p className="exercise__warning" role="alert">
          {error}
        </p>
      )}
      <label className="field">
        <span>{m.exercises.measurement}</span>
        <select
          value={draft.measurement}
          onChange={(event) => update({ measurement: event.target.value as Measurement })}
        >
          {MEASUREMENT_IDS.map((item) => (
            <option key={item} value={item}>
              {m.measurements[item]}
            </option>
          ))}
        </select>
      </label>
      {id && <p className="hint">{m.exercises.measurementLocked}</p>}
      <label className="field">
        <span>{m.exercises.equipment}</span>
        <select value={draft.equipment} onChange={(event) => update({ equipment: event.target.value as Equipment })}>
          {EQUIPMENT.map((item) => (
            <option key={item} value={item}>
              {m.equipment[item]}
            </option>
          ))}
        </select>
      </label>
      <label className="field field--switch">
        <span>{m.exercises.unilateral}</span>
        <input
          type="checkbox"
          role="switch"
          className="switch"
          checked={draft.unilateral}
          onChange={(event) => update({ unilateral: event.target.checked })}
        />
      </label>
      <div className="filters__pair">
        {([m.exercises.repMin, m.exercises.repMax] as const).map((label, position) => (
          <label key={label} className="field">
            <span>{label}</span>
            <input
              className="textInput"
              inputMode="numeric"
              value={range[position]}
              onChange={(event) =>
                setRange((current) => current.map((text, index) => (index === position ? event.target.value : text)))
              }
            />
          </label>
        ))}
      </div>
      <p className="hint">{m.exercises.repHint}</p>
      {muscleChips("primary")}
      {muscleChips("secondary")}
    </Sheet>
  );
}
