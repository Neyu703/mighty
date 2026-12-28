import { DragReorder } from "../../features/dragReorder/DragReorder";
import { useEffect, useRef, useState } from "react";
import { changedFrom } from "../../core/templates";
import { finishEdited, finishWorkout, forgottenEnd } from "../../core/workout";
import { GymPrompt } from "../../features/gyms/GymPrompt";
import { pausedSince, trainedMs } from "../../core/pauses";
import { AsideSwitch } from "../../features/suggest/AsideSwitch";
import { effortText } from "../../features/programmes/effortText";
import { formatClock } from "../../core/units";
import { useFormat, useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { editorSlice, historySlice, templatesSlice, uiSlice, type Target } from "../../store/slices";
import { ExerciseCard } from "../components/ExerciseCard";
import { Keypad } from "../components/Keypad";
import { Icon } from "../components/Icon";
import { MuscleCoverage } from "../components/MuscleCoverage";
import { Prompt } from "../components/Prompt";
import { RestBar, useWorkoutNow } from "../components/RestBar";
import { RestTimerButton } from "../components/RestTimerButton";
import { Sheet } from "../components/Sheet";
import { Toast } from "../components/Toast";
import { PauseBar, WorkoutClock } from "../components/WorkoutPause";
import { useRunningTotals } from "../useRunningTotals";

type Ask = "finish" | "discard" | "nothing" | "save" | "emptied" | "abandon" | "forgotten" | null;

/** Logs the running workout, or edits a template or a finished workout with the same controls. */
export function Editor({ target }: { target: Target }) {
  const m = useMessages();
  const format = useFormat();
  const dispatch = useAppDispatch();
  const document = useAppSelector((state) => state.editor[target]);
  const workout = useAppSelector((state) => state.editor.workout);
  const source = useAppSelector((state) => state.templates[state.editor.workout?.templateId ?? ""]);
  const original = useAppSelector((state) => state.history[state.editor.past?.id ?? ""]);
  const scale = useAppSelector((state) => state.settings.effortScale);
  const [ask, setAsk] = useState<Ask>(null);
  const [unnamed, setUnnamed] = useState(false);
  const [noting, setNoting] = useState(false);
  const [picking, setPicking] = useState(false);
  // Only worth a button once there is a choice
  const gym = useAppSelector((state) =>
    state.settings.gyms.length > 1 ? state.settings.gyms.find((item) => item.id === state.settings.gymId) : undefined,
  );
  const idleMinutes = useAppSelector((state) => Number(state.settings.idleMinutes));
  const [lastSetAt, setLastSetAt] = useState(0);
  const running = target === "workout";
  const past = target === "past";
  const keypad = useAppSelector((state) => state.ui.field !== null);
  const now = useWorkoutNow(running);
  const settled = useRef(false);
  const totals = useRunningTotals(running ? workout : null);
  useEffect(() => {
    settled.current = true;
  }, []);
  if (!document) {
    return null;
  }
  const close = () => dispatch(uiSlice.actions.uiChanged({ editor: null, field: null }));
  const open = document.exercises.flatMap((entry) => entry.sets).filter((set) => !set.done).length;

  const paused = running && pausedSince(workout) !== null;
  const time = running && workout ? formatClock(trainedMs(workout, now) / 1000) : "";

  const finish = (end?: number) => {
    const forgotten = workout && end === undefined ? forgottenEnd(workout, Date.now(), idleMinutes) : null;
    if (forgotten !== null) {
      setLastSetAt(forgotten);
      setAsk("forgotten");
      return;
    }
    const finished = workout && finishWorkout(workout, end ?? pausedSince(workout) ?? Date.now());
    if (!finished) {
      setAsk("nothing");
      return;
    }
    dispatch(historySlice.actions.saved([finished]));
    dispatch(editorSlice.actions.workoutClosed());
    const templateOfferId =
      source && !finished.shortened && !finished.programme?.target && changedFrom(source, finished)
        ? finished.id
        : null;
    dispatch(
      uiSlice.actions.uiChanged({
        editor: null,
        tab: "history",
        historyId: finished.id,
        summaryId: finished.id,
        templateOfferId,
      }),
    );
  };

  const discard = () => {
    dispatch(editorSlice.actions.workoutClosed());
    close();
  };

  const closePast = () => {
    dispatch(editorSlice.actions.pastClosed());
    close();
  };

  const savePast = () => {
    const edited = dispatch((_, getState) => getState().editor.past);
    const finished = edited && finishEdited(edited);
    if (!finished) {
      setAsk("emptied");
      return;
    }
    dispatch(historySlice.actions.saved([finished]));
    closePast();
  };

  const saveTemplate = () => {
    const template = dispatch((_, getState) => getState().editor.template);
    if (!template?.name.trim()) {
      setUnnamed(true);
      return;
    }
    dispatch(templatesSlice.actions.saved([template]));
    dispatch(editorSlice.actions.templateClosed());
    close();
  };

  const closeTemplate = () => {
    dispatch(editorSlice.actions.templateClosed());
    close();
  };

  return (
    <Sheet
      title={running ? time : past ? m.history.editTitle : m.editor.templateTitle}
      // The title of a running workout is its clock
      label={running ? m.tabs.workout : undefined}
      heading={running ? <WorkoutClock time={time} /> : undefined}
      subtitle={totals}
      onClose={running ? close : past ? closePast : closeTemplate}
      canClose={() => {
        if (past && JSON.stringify(document) !== JSON.stringify(original)) {
          setAsk("abandon");
          return false;
        }
        return true;
      }}
      closeIcon={running ? "down" : "close"}
      closeLabel={running ? m.editor.minimise : m.common.cancel}
      action={
        <>
          {running && <RestTimerButton />}
          <button
            type="button"
            className="button button--finish button--small"
            onClick={
              running
                ? () => (open > 0 ? setAsk("finish") : finish())
                : past
                  ? () => (open > 0 ? setAsk("save") : savePast())
                  : saveTemplate
            }
          >
            {running ? m.editor.finish : past ? m.common.save : m.editor.saveTemplate}
          </button>
        </>
      }
      draggable={!past}
      footer={
        <>
          <Toast closable={Boolean(keypad)} />
          {keypad ? <Keypad /> : paused ? <PauseBar /> : running && <RestBar />}
        </>
      }
    >
      <input
        className="textInput textInput--title"
        aria-label={target === "template" ? m.editor.templateName : m.editor.name}
        placeholder={target === "template" ? m.editor.templateName : m.editor.name}
        value={document.name}
        onChange={(event) => {
          setUnnamed(false);
          dispatch(editorSlice.actions.detailsChanged({ target, name: event.target.value }));
        }}
      />
      {unnamed && (
        <p className="exercise__warning" role="alert">
          {m.editor.templateNeedsName}
        </p>
      )}
      {noting || document.notes ? (
        <textarea
          autoFocus={noting}
          className="textInput textInput--quiet"
          aria-label={m.editor.notes}
          placeholder={m.editor.notes}
          rows={1}
          value={document.notes}
          onChange={(event) => dispatch(editorSlice.actions.detailsChanged({ target, notes: event.target.value }))}
        />
      ) : (
        <button type="button" className="button button--quiet button--note" onClick={() => setNoting(true)}>
          <Icon name="plus" /> {m.editor.addNote}
        </button>
      )}
      {running && gym && (
        <button type="button" className="chip gymChip" onClick={() => setPicking(true)}>
          {m.gyms.at(gym.name)}
        </button>
      )}
      {running && workout?.programme?.target && (
        <p className="hint">
          {workout.programme.target.deload
            ? m.block.deloadAim
            : m.block.aim(effortText(workout.programme.target.rir, scale, m))}
        </p>
      )}
      {picking && <GymPrompt onClose={() => setPicking(false)} />}
      {document.exercises.length === 0 && <p className="empty">{m.editor.empty}</p>}
      <DragReorder target={target}>
        {document.exercises.map((entry, index) => (
          <ExerciseCard key={entry.id} target={target} entry={entry} index={index} appear={settled.current} />
        ))}
      </DragReorder>
      {document.exercises.length > 0 && <MuscleCoverage exercises={document.exercises} />}
      <button
        type="button"
        className="button button--primary"
        onClick={() => dispatch(uiSlice.actions.uiChanged({ picker: target }))}
      >
        <Icon name="plus" /> {m.editor.addExercise}
      </button>
      {running && workout && document.exercises.length > 0 && (
        <div className="list">
          <AsideSwitch
            workout={workout}
            onChange={(aside) => dispatch(editorSlice.actions.detailsChanged({ target, aside }))}
          />
        </div>
      )}
      {running && (
        <button type="button" className="button button--danger" onClick={() => setAsk("discard")}>
          {m.editor.discard}
        </button>
      )}

      {ask === "save" && (
        <Prompt title={m.history.saveChangesTitle} body={m.editor.finishBody(open)} onClose={() => setAsk(null)}>
          <button
            type="button"
            className="button button--primary"
            onClick={() => {
              setAsk(null);
              savePast();
            }}
          >
            {m.common.save}
          </button>
          <button type="button" className="button" onClick={() => setAsk(null)}>
            {m.history.keepEditing}
          </button>
        </Prompt>
      )}
      {(ask === "abandon" || ask === "emptied") && (
        <Prompt
          title={ask === "abandon" ? m.history.abandonTitle : m.editor.nothingTitle}
          body={ask === "abandon" ? m.history.abandonBody : m.history.emptiedBody}
          onClose={() => setAsk(null)}
        >
          <button type="button" className="button button--danger" onClick={closePast}>
            {m.history.abandon}
          </button>
          <button type="button" className="button" onClick={() => setAsk(null)}>
            {m.history.keepEditing}
          </button>
        </Prompt>
      )}
      {ask === "finish" && (
        <Prompt title={m.editor.finishTitle} body={m.editor.finishBody(open)} onClose={() => setAsk(null)}>
          <button
            type="button"
            className="button button--primary"
            onClick={() => {
              setAsk(null);
              finish();
            }}
          >
            {m.editor.finish}
          </button>
          <button type="button" className="button" onClick={() => setAsk(null)}>
            {m.editor.keep}
          </button>
        </Prompt>
      )}
      {ask === "forgotten" && (
        <Prompt title={m.editor.forgottenTitle} body={m.editor.forgottenBody} onClose={() => setAsk(null)}>
          <button type="button" className="button button--primary" onClick={() => finish(lastSetAt)}>
            {m.editor.endAt(format.clockTime(lastSetAt))}
          </button>
          <button type="button" className="button" onClick={() => finish(Date.now())}>
            {m.editor.endNow}
          </button>
        </Prompt>
      )}
      {(ask === "discard" || ask === "nothing") && (
        <Prompt
          title={ask === "discard" ? m.editor.discardTitle : m.editor.nothingTitle}
          body={ask === "discard" ? m.editor.discardBody : m.editor.nothingBody}
          onClose={() => setAsk(null)}
        >
          <button type="button" className="button button--danger" onClick={discard}>
            {m.editor.discard}
          </button>
          <button type="button" className="button" onClick={() => setAsk(null)}>
            {m.editor.keep}
          </button>
        </Prompt>
      )}
    </Sheet>
  );
}
