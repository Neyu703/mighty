import { useState } from "react";
import { MEASUREMENT_IDS } from "../../data/measurements";
import { EQUIPMENT, MUSCLES, type Muscle } from "../../data/muscles";
import { asStored } from "../../core/exerciseNames";
import { newId } from "../../core/ids";
import { webLink } from "../../core/links";
import type { Exercise } from "../../core/types";
import { useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectExercises } from "../../store/selectors";
import { exercisesSlice, uiSlice } from "../../store/slices";
import { ChoiceField } from "../components/ChoiceField";
import { NumberField } from "../components/NumberDialog";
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
  const [badVideo, setBadVideo] = useState(false);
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
    const video = webLink(draft.video);
    if (draft.video?.trim() && !video) {
      setBadVideo(true);
      return;
    }
    const [low, high] = range.map((text) => Number.parseInt(text, 10));
    const repRange: Exercise["repRange"] = low! > 0 && high! >= low! ? [low!, high!] : undefined;
    dispatch(
      exercisesSlice.actions.saved([asStored({ ...draft, name: trimmed, repRange, video: video ?? undefined })]),
    );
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
      <ChoiceField
        stacked
        label={m.exercises.measurement}
        value={draft.measurement}
        options={MEASUREMENT_IDS.map((value) => ({ value, label: m.measurements[value] }))}
        onChange={(measurement) => update({ measurement })}
      />
      {id && <p className="hint">{m.exercises.measurementLocked}</p>}
      <ChoiceField
        stacked
        label={m.exercises.equipment}
        value={draft.equipment}
        options={EQUIPMENT.map((value) => ({ value, label: m.equipment[value] }))}
        onChange={(equipment) => update({ equipment })}
      />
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
          <NumberField
            key={label}
            stacked
            label={label}
            kind="integer"
            live
            value={Number(range[position]) || null}
            unset={m.prefs.auto}
            clearLabel={m.prefs.auto}
            onChange={(value) =>
              setRange((current) => current.map((text, index) => (index === position ? String(value ?? "") : text)))
            }
          />
        ))}
      </div>
      <p className="hint">{m.exercises.repHint}</p>
      <label className="field">
        <span>{m.exercises.video}</span>
        <input
          type="url"
          className="textInput"
          placeholder="https://"
          value={draft.video ?? ""}
          aria-invalid={badVideo}
          onChange={(event) => {
            setBadVideo(false);
            update({ video: event.target.value });
          }}
        />
      </label>
      {badVideo && (
        <p className="exercise__warning" role="alert">
          {m.exercises.videoInvalid}
        </p>
      )}
      {muscleChips("primary")}
      {muscleChips("secondary")}
    </Sheet>
  );
}
