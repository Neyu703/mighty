import { ExerciseThumb } from "../../features/exercisePhoto/ExercisePhoto";
import { useEffect, useState } from "react";
import { MEASUREMENTS, type SetField } from "../../data/measurements";
import { effortMark } from "../../core/effort";
import { limitOf } from "../../core/limits";
import { rangeText, repTarget } from "../../core/targets";
import type { SetEntry, WorkoutExercise } from "../../core/types";
import { formatClock } from "../../core/units";
import { useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectExerciseMap } from "../../store/selectors";
import { editorSlice, uiSlice, type Target } from "../../store/slices";
import { restOf } from "../../core/workout";
import { removeEntryLeaving, removeSetLeaving } from "../../store/leaving";
import { useCollapse } from "../../shared/ui/useCollapse";
import { ExerciseMenu } from "./ExerciseMenu";
import { Icon } from "./Icon";
import { SetMenu } from "./SetMenu";
import { SetTable } from "./SetTable";
import { useBackOff } from "../../features/backOff/useBackOff";
import { IntervalTimer } from "../../features/interval/IntervalTimer";
import { PinnedNote, PinnedNoteDialog } from "../../features/pinnedNote/PinnedNote";
import { InstructionsButton } from "../../features/instructions/InstructionsButton";
import { Substitutes } from "../../features/substitutes/Substitutes";
import { SuggestionBox } from "../../features/suggest/SuggestionBox";
import { VolumeHint } from "../../features/volume/VolumeHint";

interface ExerciseCardProps {
  target: Target;
  entry: WorkoutExercise;
  index: number;
  /** Added while the screen was already open, so it grows into place. */
  appear: boolean;
}

export function ExerciseCard({ target, entry, index, appear }: ExerciseCardProps) {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const settings = useAppSelector((state) => state.settings);
  const exercise = useAppSelector((state) => selectExerciseMap(state).get(entry.exerciseId));
  const entries = useAppSelector((state) => state.editor[target]?.exercises);
  const [menu, setMenu] = useState(false);
  // The button a popover opens at
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [noting, setNoting] = useState(false);
  const [pinning, setPinning] = useState(false);
  const [interval, setIntervalOpen] = useState(false);
  const [setMenuId, setSetMenuId] = useState<string | null>(null);
  const leaving = useAppSelector((state) => state.ui.leaving);
  const jumpedAt = useAppSelector((state) => (state.ui.jump?.entryId === entry.id ? state.ui.jump.at : 0));
  useEffect(() => {
    // An old jump must not scroll again when the workout is reopened
    if (Date.now() - jumpedAt < 1000) {
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      card.current?.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
      card.current?.animate?.([{ background: "var(--tint-wash)" }, { background: "transparent" }], 1200);
    }
  }, [jumpedAt]);
  useBackOff(target, entry, exercise);
  const card = useCollapse<HTMLElement>(appear, leaving.includes(entry.id));

  if (!exercise || !entries) {
    return null;
  }
  const fields: SetField[] = MEASUREMENTS[exercise.measurement].fields;
  const lastSet = entry.sets.at(-1);
  const nextRest = restOf(settings, entry.restSeconds, {
    type: !lastSet || lastSet.type === "warmup" ? "normal" : lastSet.type,
    restSeconds: lastSet?.restSeconds ?? null,
  });
  const ref = { target, entryId: entry.id };
  const limit = limitOf(exercise, settings);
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

  const change = (set: SetEntry, changes: Partial<SetEntry>, keep = false) =>
    dispatch(editorSlice.actions.setChanged({ ...ref, setId: set.id, changes, keep }));

  const removeEntry = () => {
    setMenu(false);
    dispatch(removeEntryLeaving(ref));
  };

  const removeSet = (set: SetEntry) => {
    dispatch(removeSetLeaving(ref, set.id));
    setSetMenuId(null);
  };

  return (
    <section
      ref={card}
      className={`exercise${inSuperset ? " exercise--superset" : ""}`}
      aria-label={exercise.name}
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
      <Substitutes target={target} entry={entry} index={index} />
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
      <SetTable
        target={target}
        entry={entry}
        exercise={exercise}
        leaving={leaving}
        onOpenMenu={(setId, button) => {
          setAnchor(button);
          setSetMenuId(setId);
        }}
        onRemove={removeSet}
        onChange={change}
      />
      <button
        type="button"
        className="button button--add"
        onClick={() => dispatch(editorSlice.actions.setAdded({ ...ref, sides: exercise.unilateral }))}
      >
        <Icon name="plus" /> {m.editor.addSet}
        {nextRest > 0 && ` (${formatClock(nextRest)})`}
      </button>

      {menu && (
        <ExerciseMenu
          target={target}
          entry={entry}
          exercise={exercise}
          anchor={anchor}
          first={index === 0}
          last={index === entries.length - 1}
          linkedBelow={linkedBelow}
          onClose={() => setMenu(false)}
          onAddNote={() => setNoting(true)}
          onPin={() => setPinning(true)}
          onInterval={() => setIntervalOpen(true)}
          onRemove={removeEntry}
        />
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
        <SetMenu
          target={target}
          exercise={exercise}
          sets={entry.sets}
          set={openSet}
          anchor={anchor}
          onChange={change}
          onRemove={() => removeSet(openSet)}
          onClose={() => setSetMenuId(null)}
        />
      )}
    </section>
  );
}
