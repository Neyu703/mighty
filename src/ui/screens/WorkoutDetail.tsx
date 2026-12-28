import { useState } from "react";
import { effortMark } from "../../core/effort";
import type { Workout } from "../../core/types";
import { toTemplate } from "../../core/workout";
import { minutesOf, withTime } from "../../core/workoutTime";
import { Rating } from "../../features/rating/Rating";
import { AsideSwitch } from "../../features/suggest/AsideSwitch";
import { ShareImage } from "../../features/shareImage/ShareImage";
import { useFormat, useMessages } from "../../i18n";
import { Icon } from "../../shared/ui/Icon";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectUnitOf } from "../../store/selectors";
import { editorSlice, historySlice, templatesSlice, uiSlice } from "../../store/slices";
import { Prompt } from "../components/Prompt";
import { Sheet } from "../components/Sheet";
import { TimeDialog } from "../components/TimeDialog";
import { setSummary } from "../setValues";
import { startWorkout } from "../startWorkout";
import { useWorkoutStats } from "./useWorkoutStats";
import { ChangeNote, Comparison, useComparison } from "./WorkoutChanges";

/** Everything about a finished workout that is needed less often than repeating it. */
function WorkoutMenu({ workout, onClose }: { workout: Workout; onClose: () => void }) {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [step, setStep] = useState<"closed" | "menu" | "time" | "delete">("closed");
  const [saved, setSaved] = useState(false);
  const close = () => setStep("closed");

  return (
    <>
      <button
        type="button"
        className="iconButton"
        aria-label={m.history.options}
        title={m.history.options}
        aria-haspopup="dialog"
        onClick={(event) => {
          setAnchor(event.currentTarget);
          setStep("menu");
        }}
      >
        <Icon name="more" />
      </button>
      {step === "menu" && (
        <Prompt anchor={anchor} title={workout.name} onClose={close}>
          <ShareImage workout={workout} />
          <AsideSwitch
            workout={workout}
            onChange={(aside) => dispatch(historySlice.actions.saved([{ ...workout, aside }]))}
          />
          <button
            type="button"
            className="button"
            onClick={() => {
              close();
              dispatch(editorSlice.actions.pastOpened(workout));
              dispatch(uiSlice.actions.uiChanged({ editor: "past" }));
            }}
          >
            {m.common.edit}
          </button>
          <button type="button" className="button" onClick={() => setStep("time")}>
            {m.workoutTime.change}
          </button>
          <button
            type="button"
            className="button"
            disabled={saved}
            onClick={() => {
              dispatch(templatesSlice.actions.saved([toTemplate(workout)]));
              setSaved(true);
            }}
          >
            {saved ? m.history.savedAsTemplate : m.history.saveAsTemplate}
          </button>
          <button type="button" className="button button--danger" onClick={() => setStep("delete")}>
            {m.common.delete}
          </button>
          <button type="button" className="button button--primary" onClick={close}>
            {m.common.done}
          </button>
        </Prompt>
      )}
      {step === "time" && (
        <TimeDialog
          title={m.workoutTime.change}
          confirm={m.common.save}
          startedAt={workout.startedAt}
          minutes={minutesOf(workout)}
          onConfirm={(startedAt, minutes) => {
            dispatch(historySlice.actions.saved([withTime(workout, startedAt, minutes)]));
            close();
          }}
          onClose={close}
        />
      )}
      {step === "delete" && (
        <Prompt title={m.history.deleteTitle} body={m.history.deleteBody} onClose={close}>
          <button
            type="button"
            className="button button--danger"
            onClick={() => {
              dispatch(historySlice.actions.removed(workout.id));
              onClose();
            }}
          >
            {m.common.delete}
          </button>
          <button type="button" className="button" onClick={close}>
            {m.common.cancel}
          </button>
        </Prompt>
      )}
    </>
  );
}

export function WorkoutDetail({ workoutId }: { workoutId: string }) {
  const m = useMessages();
  const format = useFormat();
  const dispatch = useAppDispatch();
  const effortScale = useAppSelector((state) => state.settings.effortScale);
  const workout = useAppSelector((state) => state.history[workoutId]);
  const running = useAppSelector((state) => state.editor.workout !== null);
  const { exercises, line } = useWorkoutStats();
  const unitOf = useAppSelector(selectUnitOf);
  const comparison = useComparison(workout);
  if (!workout) {
    return null;
  }
  const close = () => dispatch(uiSlice.actions.uiChanged({ historyId: null }));
  return (
    <Sheet
      title={workout.name}
      onClose={close}
      action={<WorkoutMenu workout={workout} onClose={close} />}
      footer={
        <button
          type="button"
          className="button button--primary"
          onClick={() => dispatch(startWorkout(m, toTemplate(workout)))}
        >
          {running ? m.history.openRunning : m.history.repeat}
        </button>
      }
    >
      <p className="hint">{line(workout)}</p>
      {workout.notes && <p className="notes">{workout.notes}</p>}
      {workout.exercises.map((entry) => (
        <section key={entry.id} className={`card${entry.supersetId ? " exercise--superset" : ""}`}>
          <div className="changeHead">
            <button
              type="button"
              className="exercise__name"
              onClick={() => dispatch(uiSlice.actions.uiChanged({ exerciseId: entry.exerciseId }))}
            >
              {exercises.get(entry.exerciseId)?.name ?? "?"}
            </button>
            <ChangeNote comparison={comparison} exerciseId={entry.exerciseId} />
          </div>
          {entry.notes && <p className="notes">{entry.notes}</p>}
          <ol className="setLines">
            {entry.sets.map((set) => (
              <li key={set.id}>
                {set.type !== "normal" && <span className="tag">{m.editor.typeMarks[set.type]}</span>}{" "}
                {format.decimals(setSummary(set, unitOf(entry.exerciseId)))}
                {set.rpe !== null && ` ${effortMark(set.rpe, effortScale)}`}
                {set.notes && <small> · {set.notes}</small>}
              </li>
            ))}
          </ol>
        </section>
      ))}
      <Comparison comparison={comparison} />
      <Rating workout={workout} />
    </Sheet>
  );
}
