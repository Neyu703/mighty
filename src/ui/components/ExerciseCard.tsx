import { ExerciseThumb } from "../../features/exercisePhoto/ExercisePhoto";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { MEASUREMENTS, RPE_VALUES, SET_TYPES, type SetField } from "../../data/measurements";
import { effortMark, effortValue } from "../../core/effort";
import { loadingFor } from "../../core/plates";
import { limitOf } from "../../core/limits";
import { runningRecords } from "../../core/runningRecords";
import { dropWeight } from "../../core/suggest/load";
import { previousSets, sessionsOf } from "../../core/stats";
import { rangeText, repTarget } from "../../core/targets";
import type { SetEntry, WorkoutExercise } from "../../core/types";
import { formatClock, inUnit } from "../../core/units";
import { useFormat, useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import {
  selectExerciseMap,
  selectWorkouts,
  selectWorkoutsFor,
  selectUnitOf,
  selectFieldsOf,
} from "../../store/selectors";
import { editorSlice, uiSlice, type Target } from "../../store/slices";
import { restOf } from "../../core/workout";
import { useCollapse } from "../../shared/ui/useCollapse";
import { filled, toggleSet } from "../actions";
import { fieldText, setSummary } from "../setValues";
import { setNumbers } from "../../core/sides";
import { ChoiceField } from "./ChoiceField";
import { Icon } from "./Icon";
import { NumberField } from "./NumberDialog";
import { Prompt } from "./Prompt";
import { Group } from "../../shared/ui/Group";
import { RestLine } from "./RestLine";
import { IntervalTimer } from "../../features/interval/IntervalTimer";
import { PinnedNote, PinnedNoteDialog } from "../../features/pinnedNote/PinnedNote";
import { SetTimer } from "./SetTimer";
import { SwipeRow } from "../../shared/ui/SwipeRow";
import { TargetFields } from "../../features/targets/TargetFields";
import { InstructionsButton } from "../../features/instructions/InstructionsButton";
import { TrainingMaxField } from "../../features/trainingMax/TrainingMaxField";
import { SchemeField } from "../../features/suggest/SchemeField";
import { SuggestionBox } from "../../features/suggest/SuggestionBox";
import { VolumeHint } from "../../features/volume/VolumeHint";
import { WarmupButton } from "../../features/warmup/WarmupButton";

const LEAVE_MS = 180;
const MAX_PERCENT = 150;

interface ExerciseCardProps {
  target: Target;
  entry: WorkoutExercise;
  index: number;
  /** Added while the screen was already open, so it grows into place. */
  appear: boolean;
}

export function ExerciseCard({ target, entry, index, appear }: ExerciseCardProps) {
  const m = useMessages();
  const format = useFormat();
  const dispatch = useAppDispatch();
  const settings = useAppSelector((state) => state.settings);
  const exercise = useAppSelector((state) => selectExerciseMap(state).get(entry.exerciseId));
  const unit = useAppSelector(selectUnitOf)(exercise?.id);
  const fieldsOf = useAppSelector(selectFieldsOf);
  const workouts = useAppSelector(selectWorkouts);
  const earlier = useAppSelector((state) => selectWorkoutsFor(state, target));
  const entries = useAppSelector((state) => state.editor[target]?.exercises);
  const running = useAppSelector((state) => state.editor.workout);
  const [menu, setMenu] = useState(false);
  // The button a popover opens at
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [noting, setNoting] = useState(false);
  const [pinning, setPinning] = useState(false);
  const [interval, setIntervalOpen] = useState(false);
  const [setMenuId, setSetMenuId] = useState<string | null>(null);
  const [shaken, setShaken] = useState<string | null>(null);
  const [leaving, setLeaving] = useState<string | null>(null);
  const [restOpen, setRestOpen] = useState<string | null>(null);
  // Sets that are there when the screen opens must not animate
  const settled = useRef(false);
  const jumpedAt = useAppSelector((state) => (state.ui.jump?.entryId === entry.id ? state.ui.jump.at : 0));
  useEffect(() => {
    // An old jump must not scroll again when the workout is reopened
    if (Date.now() - jumpedAt < 1000) {
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      card.current?.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
      card.current?.animate?.([{ background: "var(--tint-wash)" }, { background: "transparent" }], 1200);
    }
  }, [jumpedAt]);
  useEffect(() => {
    settled.current = true;
  }, []);
  const card = useCollapse<HTMLElement>(appear, leaving === entry.id);
  const active = useAppSelector((state) => state.ui.field);
  const timing = useAppSelector((state) => state.editor.stopwatch?.setId);

  if (!exercise || !entries) {
    return null;
  }
  const fields: SetField[] = MEASUREMENTS[exercise.measurement].fields;
  const allFields = fieldsOf(exercise.id, exercise.measurement);
  const extras = allFields.slice(fields.length);
  const lastSession = sessionsOf(earlier, exercise.id)[0];
  const previous = previousSets(lastSession, entry.sets);
  const lastSet = entry.sets.at(-1);
  const nextRest = restOf(settings, entry.restSeconds, {
    type: !lastSet || lastSet.type === "warmup" ? "normal" : lastSet.type,
    restSeconds: lastSet?.restSeconds ?? null,
  });
  const ref = { target, entryId: entry.id };
  const limit = limitOf(exercise, settings);
  const records =
    target === "workout" && running && settings.showRecords
      ? runningRecords(running, workouts, exercise.id, exercise.measurement)
      : undefined;
  const inSuperset = entry.supersetId !== null;
  const reps = fields.includes("reps") ? repTarget(entry) : null;
  const targetText = [
    reps && `${rangeText(reps)} ${m.fields.reps}`,
    entry.targetRpe && effortMark(entry.targetRpe, settings.effortScale),
  ]
    .filter(Boolean)
    .join(" · ");
  const linkedBelow = inSuperset && entries[index + 1]?.supersetId === entry.supersetId;
  const openSet = entry.sets.find((set) => set.id === setMenuId);
  const numbers = setNumbers(entry.sets);
  // Only the set that is up next offers the stopwatch, plus the one it is running on
  const timed =
    target === "workout" && fields.includes("seconds") ? entry.sets.find((set) => !set.done)?.id : undefined;

  const fieldLabel = (field: SetField) => {
    if (field !== "weight") {
      return m.fields[field];
    }
    if (exercise.measurement === "weightedBodyweight") {
      return m.fields.extraWeight;
    }
    return exercise.measurement === "assisted" ? m.fields.assistWeight : unit;
  };

  const cell = (set: SetEntry, position: number, last: SetEntry | null | undefined, field: SetField) => {
    const editing = active?.setId === set.id && active.field === field;
    const value = fieldText(set, field, unit);
    const share = target === "template" && field === "weight" && set.percent ? `${set.percent} %` : "";
    // A target stands in for an empty rep cell, before what was done last time
    const shown =
      share || value || (field === "reps" && reps ? rangeText(reps) : last ? fieldText(last, field, unit) : "");
    const extra = extras.includes(field);
    return (
      <button
        key={field}
        type="button"
        className={`cell${editing ? " cell--active" : ""}${value ? "" : " cell--empty"}`}
        // The value belongs to the name, or a screen reader never says what was logged
        aria-label={`${fieldLabel(field)}, ${m.editor.set} ${position + 1}${value ? `: ${value}` : ""}`}
        aria-pressed={editing}
        onClick={(event) => {
          dispatch(uiSlice.actions.uiChanged({ field: { ...ref, setId: set.id, field } }));
          const button = event.currentTarget;
          // The pad covers the lower part of the screen
          setTimeout(() => button.scrollIntoView({ block: "nearest", behavior: "smooth" }), 50);
        }}
      >
        {extra && <small>{fieldLabel(field)}</small>}
        {format.decimals(shown)}
      </button>
    );
  };

  const change = (set: SetEntry, changes: Partial<SetEntry>, keep = false) =>
    dispatch(editorSlice.actions.setChanged({ ...ref, setId: set.id, changes, keep }));

  const tick = (set: SetEntry) => {
    dispatch(uiSlice.actions.uiChanged({ field: null }));
    if (!dispatch(toggleSet(target, entry.id, set.id))) {
      setShaken(set.id);
    }
  };

  const dropWeightOf = (set: SetEntry) =>
    dropWeight({
      sets: entry.sets,
      setId: set.id,
      percent: Number(settings.dropShare),
      exercise,
      unit,
      steps: inUnit(settings.steps, unit, settings.unit),
      loading: loadingFor(exercise.equipment, unit, inUnit(settings.bars, unit, settings.unit), settings.platesOff),
    });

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
      ref={card}
      className={`exercise${inSuperset ? " exercise--superset" : ""}`}
      style={{ viewTransitionName: `entry-${entry.id}` }}
    >
      <header className="exercise__head">
        <ExerciseThumb exerciseId={exercise.id} />
        <button
          type="button"
          className="exercise__name"
          onClick={() => dispatch(uiSlice.actions.uiChanged({ exerciseId: exercise.id }))}
        >
          {exercise.name}
        </button>
        <InstructionsButton exerciseId={exercise.id} name={exercise.name} />
        <button
          type="button"
          className="exercise__more"
          aria-label={m.editor.exerciseOptions}
          title={m.editor.exerciseOptions}
          onClick={(event) => {
            setAnchor(event.currentTarget);
            setMenu(true);
          }}
        >
          <Icon name="more" />
        </button>
      </header>
      {(inSuperset || targetText) && (
        <p className="exercise__meta">
          {inSuperset && <span className="tag">{m.editor.supersetLabel}</span>}
          {targetText && <span className="exercise__target">{m.editor.target(targetText)}</span>}
        </p>
      )}
      {limit && (
        <p className="exercise__warning">
          {limit === "exercise" ? m.editor.offLimits : m.editor.muscleOffLimits(m.muscles[limit])}
        </p>
      )}
      <PinnedNote exerciseId={exercise.id} onEdit={() => setPinning(true)} />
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
      {target === "workout" && <SuggestionBox exercise={exercise} sets={entry.sets} targets={entry} onApply={change} />}
      {target === "workout" && !limit && <VolumeHint entry={entry} />}
      <div
        className={`sets sets--${fields.length}${target === "template" ? " sets--template" : ""}${settings.showPrevious ? "" : " sets--noPrevious"}`}
      >
        <div className="sets__row sets__row--head" aria-hidden="true">
          <span>{m.editor.set}</span>
          {settings.showPrevious && <span>{m.editor.previous}</span>}
          {fields.map((field) => (
            <span key={field}>{fieldLabel(field)}</span>
          ))}
          {target !== "template" && (
            <span>
              <Icon name="check" />
            </span>
          )}
        </div>
        {entry.sets.map((set, position) => {
          const last = previous[position];
          const record = records?.has(set.id) ?? false;
          const mark = set.type === "normal" ? String(numbers[position]) : m.editor.typeMarks[set.type];
          return (
            <SetBlock key={set.id} done={set.done} appear={settled.current} leaving={leaving === set.id}>
              <SwipeRow label={m.editor.removeSet} onRemove={() => removeSet(set)}>
                <div
                  className={`sets__row${shaken === set.id ? " sets__row--missing" : ""}`}
                  onAnimationEnd={() => setShaken(null)}
                >
                  <button
                    type="button"
                    className={`sets__mark sets__mark--${set.type}${record ? " sets__mark--record" : ""}`}
                    aria-label={`${m.editor.set} ${position + 1}, ${m.editor.types[set.type]}${record ? `, ${m.editor.recordMark}` : ""}`}
                    onClick={(event) => {
                      setAnchor(event.currentTarget);
                      setSetMenuId(set.id);
                    }}
                  >
                    {mark}
                    {record && <small>{m.editor.recordMark}</small>}
                    {set.side && <small>{m.editor.sideMarks[set.side]}</small>}
                    {set.rpe !== null && <small>{effortMark(set.rpe, settings.effortScale)}</small>}
                  </button>
                  {settings.showPrevious && (
                    <button
                      type="button"
                      className="sets__previous"
                      disabled={!last}
                      onClick={() =>
                        last &&
                        change(
                          set,
                          filled(allFields, { weight: null, reps: null, distance: null, seconds: null }, last),
                          true,
                        )
                      }
                    >
                      {last ? format.decimals(setSummary(last, unit)) : "–"}
                    </button>
                  )}
                  {fields.map((field) => cell(set, position, last, field))}
                  {target !== "template" && (
                    <button
                      type="button"
                      className="sets__tick"
                      aria-pressed={set.done}
                      aria-label={set.done ? m.editor.untick : m.editor.tick}
                      title={set.done ? m.editor.untick : m.editor.tick}
                      onClick={() => tick(set)}
                    >
                      <Icon name="check" />
                    </button>
                  )}
                </div>
              </SwipeRow>
              {extras.length > 0 && (
                <div className="sets__extras">{extras.map((field) => cell(set, position, last, field))}</div>
              )}
              {(set.id === timed || set.id === timing) && <SetTimer entryId={entry.id} set={set} />}
              {(restOf(settings, entry.restSeconds, set) > 0 || (set.restSeconds ?? null) !== null) && (
                <RestLine
                  target={target}
                  entryId={entry.id}
                  set={set}
                  number={position + 1}
                  seconds={restOf(settings, entry.restSeconds, set)}
                  open={restOpen === set.id}
                  onToggle={() => {
                    dispatch(uiSlice.actions.uiChanged({ field: null }));
                    setRestOpen(restOpen === set.id ? null : set.id);
                  }}
                />
              )}
            </SetBlock>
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
        className="button button--add"
        onClick={() => dispatch(editorSlice.actions.setAdded({ ...ref, sides: exercise.unilateral }))}
      >
        <Icon name="plus" /> {m.editor.addSet}
        {nextRest > 0 && ` (${formatClock(nextRest)})`}
      </button>

      {menu && (
        <Prompt anchor={anchor} title={exercise.name} onClose={() => setMenu(false)}>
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
          <WarmupButton
            target={target}
            entryId={entry.id}
            exercise={exercise}
            sets={entry.sets}
            onAdded={() => setMenu(false)}
          />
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
          <button
            type="button"
            className="button"
            onClick={() => {
              setPinning(true);
              setMenu(false);
            }}
          >
            {m.editor.pinnedNote}
          </button>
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
          <div className="prompt__pair">
            <button type="button" className="button" disabled={index === 0} onClick={() => move(-1)}>
              {m.editor.moveUp}
            </button>
            <button type="button" className="button" disabled={index === entries.length - 1} onClick={() => move(1)}>
              {m.editor.moveDown}
            </button>
          </div>
          <Group title={m.editor.targetsAndTimers} folded>
            {exercise.measurement === "weightReps" && <TrainingMaxField exerciseId={exercise.id} />}
            {settings.suggestions && <SchemeField exerciseId={exercise.id} />}
            <NumberField
              stacked
              label={m.editor.rest}
              kind="duration"
              value={entry.restSeconds}
              unset={`${m.editor.restDefault} (${formatClock(settings.restSeconds)})`}
              clearLabel={m.editor.restDefault}
              onChange={(restSeconds) =>
                dispatch(editorSlice.actions.entryChanged({ ...ref, changes: { restSeconds } }))
              }
            />
            {target === "template" && (
              <TargetFields
                targets={entry}
                reps={fields.includes("reps")}
                onChange={(changes) => dispatch(editorSlice.actions.entryChanged({ ...ref, changes }))}
              />
            )}
            {target === "workout" && (
              <button
                type="button"
                className="button"
                onClick={() => {
                  setIntervalOpen(true);
                  setMenu(false);
                }}
              >
                {m.interval.title}
              </button>
            )}
          </Group>
          <button type="button" className="button button--danger" onClick={removeEntry}>
            {m.editor.removeExercise}
          </button>
          <button type="button" className="button button--primary" onClick={() => setMenu(false)}>
            {m.common.done}
          </button>
        </Prompt>
      )}

      {interval && (
        <IntervalTimer
          entryId={entry.id}
          exercise={exercise}
          sets={entry.sets}
          onClose={() => setIntervalOpen(false)}
        />
      )}
      {pinning && <PinnedNoteDialog exerciseId={exercise.id} name={exercise.name} onClose={() => setPinning(false)} />}

      {openSet && (
        <Prompt
          anchor={anchor}
          title={`${m.editor.set} ${entry.sets.indexOf(openSet) + 1}`}
          onClose={() => setSetMenuId(null)}
        >
          <div className="chips" role="radiogroup" aria-label={m.editor.setType}>
            {SET_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                role="radio"
                aria-checked={openSet.type === type}
                className="chip"
                onClick={() => {
                  // One tap applies and closes; tapping the active type takes it back
                  const next = openSet.type === type ? "normal" : type;
                  const weight = next === "drop" ? dropWeightOf(openSet) : null;
                  change(openSet, { type: next, ...(weight !== null && { weight }) });
                  setSetMenuId(null);
                }}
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
          {target === "template" && exercise.measurement === "weightReps" && (
            <NumberField
              stacked
              label={m.editor.percent}
              kind="integer"
              value={openSet.percent ?? null}
              unset={m.editor.percentOff}
              clearLabel={m.editor.percentOff}
              onChange={(percent) =>
                change(openSet, { percent: percent ? Math.min(MAX_PERCENT, Math.round(percent)) : null })
              }
            />
          )}
          {target !== "template" && (
            <ChoiceField
              stacked
              label={m.editor[settings.effortScale]}
              value={openSet.rpe ?? 0}
              options={[
                { value: 0, label: m.editor.effortNone },
                ...RPE_VALUES.map((value) => ({ value, label: String(effortValue(value, settings.effortScale)) })),
              ]}
              onChange={(rpe) => change(openSet, { rpe: rpe || null })}
            />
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

interface SetBlockProps {
  done: boolean;
  appear: boolean;
  leaving: boolean;
  children: ReactNode;
}

/** A set with what belongs under it; grows in when added and folds away when removed. */
function SetBlock({ done, appear, leaving, children }: SetBlockProps) {
  const ref = useCollapse<HTMLDivElement>(appear, leaving);
  return (
    <div ref={ref} className={`set${done ? " set--done" : ""}`}>
      {children}
    </div>
  );
}
