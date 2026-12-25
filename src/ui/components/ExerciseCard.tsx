import { useState } from "react";
import { MEASUREMENTS, REST_CHOICES, RPE_VALUES, SET_TYPES, type SetField } from "../../data/measurements";
import { isLoggable, restsAfter } from "../../core/workout";
import { suggest } from "../../core/progression";
import { previousSets, sessionsOf } from "../../core/stats";
import type { SetEntry, WorkoutExercise } from "../../core/types";
import { formatClock, fromKg, toKg } from "../../core/units";
import { WEIGHT_STEPS } from "../../data/progression";
import { useMessages } from "../../i18n";
import { unlockSound } from "../../platform/sound";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectExerciseMap, selectWorkouts } from "../../store/selectors";
import { editorSlice, uiSlice, type Target } from "../../store/slices";
import { fieldText, parseField, setSummary } from "../setValues";
import { Icon } from "./Icon";
import { Prompt } from "./Prompt";
import { ValueInput } from "./ValueInput";

interface ExerciseCardProps {
  target: Target;
  entry: WorkoutExercise;
  index: number;
}

export function ExerciseCard({ target, entry, index }: ExerciseCardProps) {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const unit = useAppSelector((state) => state.settings.unit);
  const defaultRest = useAppSelector((state) => state.settings.restSeconds);
  const exercise = useAppSelector((state) => selectExerciseMap(state).get(entry.exerciseId));
  const workouts = useAppSelector(selectWorkouts);
  const entries = useAppSelector((state) => state.editor[target]?.exercises);
  const [menu, setMenu] = useState(false);
  const [noting, setNoting] = useState(false);
  const [setMenuId, setSetMenuId] = useState<string | null>(null);
  const [shaken, setShaken] = useState<string | null>(null);

  if (!exercise || !entries) {
    return null;
  }
  const fields: SetField[] = MEASUREMENTS[exercise.measurement].fields;
  const lastSession = sessionsOf(workouts, exercise.id)[0];
  const previous = previousSets(lastSession, entry.sets);
  const rest = entry.restSeconds ?? defaultRest;
  const ref = { target, entryId: entry.id };
  const inSuperset = entry.supersetId !== null;
  const linkedBelow = inSuperset && entries[index + 1]?.supersetId === entry.supersetId;
  const openSet = entry.sets.find((set) => set.id === setMenuId);
  let working = 0;

  const fieldLabel = (field: SetField) => {
    if (field !== "weight") {
      return m.fields[field];
    }
    if (exercise.measurement === "weightedBodyweight") {
      return m.fields.extraWeight;
    }
    return exercise.measurement === "assisted" ? m.fields.assistWeight : unit;
  };

  const change = (set: SetEntry, changes: Partial<SetEntry>) =>
    dispatch(editorSlice.actions.setChanged({ ...ref, setId: set.id, changes }));

  /** Fills empty fields from last time, so a repeated set is logged with a single tap. */
  const filled = (set: SetEntry, from: SetEntry | null | undefined): Partial<SetEntry> =>
    Object.fromEntries(fields.map((field) => [field, set[field] ?? from?.[field] ?? null]));

  const tick = (set: SetEntry, from: SetEntry | null | undefined) => {
    if (set.done) {
      change(set, { done: false });
      return;
    }
    const values = filled(set, from);
    if (!isLoggable({ ...set, ...values }, exercise.measurement)) {
      setShaken(set.id);
      return;
    }
    change(set, { ...values, done: true });
    unlockSound();
    if (restsAfter(entries, index)) {
      dispatch(editorSlice.actions.restStarted({ seconds: rest, now: Date.now() }));
    }
  };

  const openSets = entry.sets.filter((set) => !set.done && set.type === "normal");
  const suggestion =
    target === "workout" && openSets.length > 0
      ? suggest(
          exercise,
          lastSession?.sets,
          unit,
          Math.floor((Date.now() - (lastSession?.startedAt ?? 0)) / 86_400_000),
        )
      : null;
  /** The target is a floor: a set that had more reps last time keeps them. */
  const targetFor = (set: SetEntry): Partial<SetEntry> => {
    const before = previous[entry.sets.indexOf(set)];
    const sameLoad = suggestion!.weight === null || before?.weight === suggestion!.weight;
    const keeps = sameLoad && suggestion!.reason.kind !== "afterBreak";
    return {
      reps: keeps ? Math.max(suggestion!.reps, before?.reps ?? 0) : suggestion!.reps,
      ...(suggestion!.weight === null ? {} : { weight: suggestion!.weight }),
    };
  };
  const applied =
    suggestion !== null &&
    openSets.every((set) => {
      const wanted = targetFor(set);
      return set.reps === wanted.reps && (wanted.weight === undefined || set.weight === wanted.weight);
    });
  const useSuggestion = () =>
    openSets.map((set) => [set, targetFor(set)] as const).forEach(([set, to]) => change(set, to));

  /** The set that is up next gets one-tap weight steps. */
  const nextSet = target === "workout" ? entry.sets.find((set) => !set.done) : undefined;
  const step = WEIGHT_STEPS[exercise.equipment][unit];
  const nudge = (set: SetEntry, from: SetEntry | null | undefined, direction: -1 | 1) => {
    const current = set.weight ?? from?.weight ?? 0;
    change(set, { weight: toKg(Math.max(0, fromKg(current, unit) + direction * step), unit) });
  };

  const removeEntry = () => {
    dispatch(uiSlice.actions.uiChanged({ toast: { kind: "entryChanged", target, entry, index, change: "removed" } }));
    dispatch(editorSlice.actions.entryRemoved(ref));
  };

  const removeSet = (set: SetEntry) => {
    const position = entry.sets.indexOf(set);
    dispatch(editorSlice.actions.setRemoved({ ...ref, setId: set.id }));
    dispatch(uiSlice.actions.uiChanged({ toast: { kind: "setRemoved", ...ref, set, index: position } }));
    setSetMenuId(null);
  };

  return (
    <section className={`card exercise${inSuperset ? " exercise--superset" : ""}`}>
      <header className="exercise__head">
        <button
          type="button"
          className="exercise__name"
          onClick={() => dispatch(uiSlice.actions.uiChanged({ exerciseId: exercise.id }))}
        >
          {exercise.name}
        </button>
        <button
          type="button"
          className="iconButton"
          aria-label={m.editor.exerciseOptions}
          onClick={() => setMenu(true)}
        >
          <Icon name="more" />
        </button>
      </header>
      <p className="exercise__meta">
        {inSuperset && <span className="tag">{m.editor.supersetLabel}</span>}
        <span>
          {m.editor.rest}: {rest > 0 ? formatClock(rest) : m.editor.restOff}
        </span>
      </p>
      {(noting || entry.notes) && (
        <input
          autoFocus={noting}
          className="textInput textInput--quiet"
          aria-label={m.editor.exerciseNotes}
          placeholder={m.editor.exerciseNotes}
          value={entry.notes}
          onChange={(event) =>
            dispatch(editorSlice.actions.entryChanged({ ...ref, changes: { notes: event.target.value } }))
          }
        />
      )}
      {suggestion && (
        <div className="suggestion">
          <p>
            <strong>
              {m.editor.suggestion}: {suggestion.weight === null ? "" : `${fromKg(suggestion.weight, unit)} ${unit} `}×{" "}
              {suggestion.reps}
            </strong>
            <small>
              {suggestion.reason.kind === "moreReps"
                ? m.editor.moreReps(suggestion.reason.top)
                : suggestion.reason.kind === "afterBreak"
                  ? m.editor.afterBreak(suggestion.reason.days)
                  : m.editor[suggestion.reason.kind](suggestion.reason.sets, suggestion.reason.reps)}
            </small>
          </p>
          <button type="button" className="chip" aria-pressed={applied} onClick={useSuggestion}>
            {applied ? <Icon name="check" /> : m.editor.use}
          </button>
        </div>
      )}
      <div className={`sets sets--${fields.length}${target === "template" ? " sets--template" : ""}`}>
        <div className="sets__row sets__row--head" aria-hidden="true">
          <span>{m.editor.set}</span>
          <span>{m.editor.previous}</span>
          {fields.map((field) => (
            <span key={field}>{fieldLabel(field)}</span>
          ))}
          {target === "workout" && <span />}
        </div>
        {entry.sets.map((set, position) => {
          const last = previous[position];
          if (set.type !== "warmup") {
            working++;
          }
          const mark = set.type === "normal" ? String(working) : m.editor.typeMarks[set.type];
          return (
            <div key={set.id}>
              <div
                className={`sets__row${set.done ? " sets__row--done" : ""}${shaken === set.id ? " sets__row--missing" : ""}`}
                onAnimationEnd={() => setShaken(null)}
              >
                <button
                  type="button"
                  className={`sets__mark sets__mark--${set.type}`}
                  aria-label={`${m.editor.set} ${position + 1}, ${m.editor.types[set.type]}`}
                  onClick={() => setSetMenuId(set.id)}
                >
                  {mark}
                  {set.side && <small>{m.editor.sideMarks[set.side]}</small>}
                  {set.rpe !== null && <small>@{set.rpe}</small>}
                </button>
                <button
                  type="button"
                  className="sets__previous"
                  disabled={!last}
                  onClick={() =>
                    last &&
                    change(set, filled({ ...set, weight: null, reps: null, distance: null, seconds: null }, last))
                  }
                >
                  {last ? setSummary(last, unit) : "–"}
                </button>
                {fields.map((field) => (
                  <ValueInput
                    key={field}
                    label={`${fieldLabel(field)}, ${m.editor.set} ${position + 1}`}
                    inputMode={field === "reps" || field === "seconds" ? "numeric" : "decimal"}
                    value={fieldText(set, field, unit)}
                    placeholder={last ? fieldText(last, field, unit) : ""}
                    onCommit={(text) => change(set, { [field]: parseField(text, field, unit) })}
                  />
                ))}
                {target === "workout" && (
                  <button
                    type="button"
                    className="sets__tick"
                    aria-pressed={set.done}
                    aria-label={set.done ? m.editor.untick : m.editor.tick}
                    onClick={() => tick(set, last)}
                  >
                    <Icon name="check" />
                  </button>
                )}
              </div>
              {set.id === nextSet?.id && fields.includes("weight") && (
                <div className="nudge">
                  <button
                    type="button"
                    className="chip"
                    aria-label={m.editor.lighter(`${step} ${unit}`)}
                    onClick={() => nudge(set, last, -1)}
                  >
                    −{step}
                  </button>
                  <button
                    type="button"
                    className="chip"
                    aria-label={m.editor.heavier(`${step} ${unit}`)}
                    onClick={() => nudge(set, last, 1)}
                  >
                    +{step}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
      {shaken && (
        <p className="exercise__warning" role="alert">
          {m.editor.missing}
        </p>
      )}
      <button
        type="button"
        className="button button--quiet"
        onClick={() => dispatch(editorSlice.actions.setAdded(ref))}
      >
        <Icon name="plus" /> {m.editor.addSet}
      </button>

      {menu && (
        <Prompt title={exercise.name} onClose={() => setMenu(false)}>
          {!entry.notes && (
            <button
              type="button"
              className="button"
              onClick={() => {
                setNoting(true);
                setMenu(false);
              }}
            >
              {m.editor.addNote}
            </button>
          )}
          <label className="field">
            <span>{m.editor.rest}</span>
            <select
              value={entry.restSeconds ?? ""}
              onChange={(event) =>
                dispatch(
                  editorSlice.actions.entryChanged({
                    ...ref,
                    changes: { restSeconds: event.target.value === "" ? null : Number(event.target.value) },
                  }),
                )
              }
            >
              <option value="">
                {m.editor.restDefault} ({formatClock(defaultRest)})
              </option>
              {REST_CHOICES.map((seconds) => (
                <option key={seconds} value={seconds}>
                  {seconds === 0 ? m.editor.restOff : formatClock(seconds)}
                </option>
              ))}
            </select>
          </label>
          {(linkedBelow || index < entries.length - 1) && (
            <button
              type="button"
              className="button"
              onClick={() => {
                dispatch(editorSlice.actions.supersetToggled(ref));
                setMenu(false);
              }}
            >
              {linkedBelow ? m.editor.unlinkSuperset : m.editor.superset}
            </button>
          )}
          <button
            type="button"
            className="button"
            onClick={() => {
              dispatch(uiSlice.actions.uiChanged({ picker: target, replacing: entry.id }));
              setMenu(false);
            }}
          >
            {m.editor.replace}
          </button>
          <div className="prompt__pair">
            <button
              type="button"
              className="button"
              disabled={index === 0}
              onClick={() => dispatch(editorSlice.actions.entryMoved({ ...ref, by: -1 }))}
            >
              {m.editor.moveUp}
            </button>
            <button
              type="button"
              className="button"
              disabled={index === entries.length - 1}
              onClick={() => dispatch(editorSlice.actions.entryMoved({ ...ref, by: 1 }))}
            >
              {m.editor.moveDown}
            </button>
          </div>
          <button type="button" className="button button--danger" onClick={removeEntry}>
            {m.editor.removeExercise}
          </button>
          <button type="button" className="button button--primary" onClick={() => setMenu(false)}>
            {m.common.done}
          </button>
        </Prompt>
      )}

      {openSet && (
        <Prompt title={`${m.editor.set} ${entry.sets.indexOf(openSet) + 1}`} onClose={() => setSetMenuId(null)}>
          <div className="chips" role="radiogroup" aria-label={m.editor.setType}>
            {SET_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                role="radio"
                aria-checked={openSet.type === type}
                className="chip"
                onClick={() => change(openSet, { type })}
              >
                {m.editor.types[type]}
              </button>
            ))}
          </div>
          {exercise.unilateral && (
            <div className="chips" role="radiogroup" aria-label={m.editor.side}>
              {(["left", "right", null] as const).map((side) => (
                <button
                  key={side ?? "none"}
                  type="button"
                  role="radio"
                  aria-checked={openSet.side === side}
                  className="chip"
                  onClick={() => change(openSet, { side })}
                >
                  {m.editor.sides[side ?? "none"]}
                </button>
              ))}
            </div>
          )}
          {target === "workout" && (
            <label className="field">
              <span>{m.editor.rpe}</span>
              <select
                value={openSet.rpe ?? ""}
                onChange={(event) =>
                  change(openSet, { rpe: event.target.value === "" ? null : Number(event.target.value) })
                }
              >
                <option value="">{m.editor.rpeNone}</option>
                {RPE_VALUES.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button type="button" className="button button--danger" onClick={() => removeSet(openSet)}>
            {m.editor.removeSet}
          </button>
          <button type="button" className="button button--primary" onClick={() => setSetMenuId(null)}>
            {m.common.done}
          </button>
        </Prompt>
      )}
    </section>
  );
}
