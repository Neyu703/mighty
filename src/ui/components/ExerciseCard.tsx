import { useState } from "react";
import { flushSync } from "react-dom";
import { MEASUREMENTS, REST_CHOICES, RPE_VALUES, SET_TYPES, type SetField } from "../../data/measurements";
import { suggest } from "../../core/progression";
import { previousSets, sessionsOf } from "../../core/stats";
import type { SetEntry, WorkoutExercise } from "../../core/types";
import { formatClock, fromKg } from "../../core/units";
import { useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectExerciseMap, selectWorkouts } from "../../store/selectors";
import { editorSlice, uiSlice, type Target } from "../../store/slices";
import { filled, toggleSet } from "../actions";
import { fieldText, setSummary } from "../setValues";
import { Icon } from "./Icon";
import { Prompt } from "./Prompt";
import { RestLine } from "./RestLine";

const LEAVE_MS = 180;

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
  const [leaving, setLeaving] = useState<string | null>(null);
  const active = useAppSelector((state) => state.ui.field);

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

  const tick = (set: SetEntry) => {
    dispatch(uiSlice.actions.uiChanged({ field: null }));
    if (!dispatch(toggleSet(target, entry.id, set.id))) {
      setShaken(set.id);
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

  /** Lets a row or block collapse before it is taken out. */
  const leaveThen = (id: string, remove: () => void) => {
    setLeaving(id);
    setTimeout(() => {
      setLeaving(null);
      remove();
    }, LEAVE_MS);
  };

  const removeEntry = () => {
    dispatch(uiSlice.actions.uiChanged({ toast: { kind: "entryChanged", target, entry, index, change: "removed" } }));
    setMenu(false);
    leaveThen(entry.id, () => dispatch(editorSlice.actions.entryRemoved(ref)));
  };

  /** Slides the blocks to their new places where the browser can. */
  const move = (by: -1 | 1) => {
    const apply = () => dispatch(editorSlice.actions.entryMoved({ ...ref, by }));
    if (document.startViewTransition) {
      setMenu(false);
      document.startViewTransition(() => flushSync(apply));
    } else {
      apply();
    }
  };

  const removeSet = (set: SetEntry) => {
    const position = entry.sets.indexOf(set);
    leaveThen(set.id, () => dispatch(editorSlice.actions.setRemoved({ ...ref, setId: set.id })));
    dispatch(uiSlice.actions.uiChanged({ toast: { kind: "setRemoved", ...ref, set, index: position } }));
    setSetMenuId(null);
  };

  return (
    <section
      className={`exercise${inSuperset ? " exercise--superset" : ""}${leaving === entry.id ? " leaving" : ""}`}
      style={{ viewTransitionName: `entry-${entry.id}` }}
    >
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
          className="exercise__more"
          aria-label={m.editor.exerciseOptions}
          onClick={() => setMenu(true)}
        >
          <Icon name="more" />
        </button>
      </header>
      {inSuperset && (
        <p className="exercise__meta">
          <span className="tag">{m.editor.supersetLabel}</span>
        </p>
      )}
      {(noting || entry.notes) && (
        <input
          autoFocus={noting}
          className="textInput"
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
          {target === "workout" && (
            <span>
              <Icon name="check" />
            </span>
          )}
        </div>
        {entry.sets.map((set, position) => {
          const last = previous[position];
          if (set.type !== "warmup") {
            working++;
          }
          const mark = set.type === "normal" ? String(working) : m.editor.typeMarks[set.type];
          return (
            <div key={set.id} className={`set${set.done ? " set--done" : ""}${leaving === set.id ? " leaving" : ""}`}>
              <div
                className={`sets__row${shaken === set.id ? " sets__row--missing" : ""}`}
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
                    change(set, filled(fields, { weight: null, reps: null, distance: null, seconds: null }, last))
                  }
                >
                  {last ? setSummary(last, unit) : "–"}
                </button>
                {fields.map((field) => {
                  const editing = active?.setId === set.id && active.field === field;
                  const text = fieldText(set, field, unit);
                  return (
                    <button
                      key={field}
                      type="button"
                      className={`cell${editing ? " cell--active" : ""}${text ? "" : " cell--empty"}`}
                      aria-label={`${fieldLabel(field)}, ${m.editor.set} ${position + 1}`}
                      aria-pressed={editing}
                      onClick={(event) => {
                        dispatch(uiSlice.actions.uiChanged({ field: { ...ref, setId: set.id, field } }));
                        const cell = event.currentTarget;
                        // The pad covers the lower part of the screen
                        setTimeout(() => cell.scrollIntoView({ block: "nearest", behavior: "smooth" }), 50);
                      }}
                    >
                      {text || (last ? fieldText(last, field, unit) : "")}
                    </button>
                  );
                })}
                {target === "workout" && (
                  <button
                    type="button"
                    className="sets__tick"
                    aria-pressed={set.done}
                    aria-label={set.done ? m.editor.untick : m.editor.tick}
                    onClick={() => tick(set)}
                  >
                    <Icon name="check" />
                  </button>
                )}
              </div>
              {target === "workout" && rest > 0 && <RestLine setId={set.id} seconds={rest} done={set.done} />}
            </div>
          );
        })}
      </div>
      {shaken && (
        <p className="exercise__warning" role="alert">
          {m.editor.missing}
        </p>
      )}
      <button type="button" className="button button--add" onClick={() => dispatch(editorSlice.actions.setAdded(ref))}>
        <Icon name="plus" /> {m.editor.addSet}
        {rest > 0 && ` (${formatClock(rest)})`}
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
            <button type="button" className="button" disabled={index === 0} onClick={() => move(-1)}>
              {m.editor.moveUp}
            </button>
            <button type="button" className="button" disabled={index === entries.length - 1} onClick={() => move(1)}>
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
