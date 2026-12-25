import { useState } from "react";
import { changedFrom } from "../../core/templates";
import { finishWorkout } from "../../core/workout";
import { GymPrompt } from "../../features/gyms/GymPrompt";
import { formatClock } from "../../core/units";
import { useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { editorSlice, historySlice, templatesSlice, uiSlice, type Target } from "../../store/slices";
import { ExerciseCard } from "../components/ExerciseCard";
import { Keypad } from "../components/Keypad";
import { Icon } from "../components/Icon";
import { Prompt } from "../components/Prompt";
import { RestBar, useNow } from "../components/RestBar";
import { Sheet } from "../components/Sheet";
import { Toast } from "../components/Toast";

type Ask = "finish" | "discard" | "nothing" | null;

/** Logs the running workout, or edits a template with the same controls. */
export function Editor({ target }: { target: Target }) {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const document = useAppSelector((state) => state.editor[target]);
  const workout = useAppSelector((state) => state.editor.workout);
  const source = useAppSelector((state) => state.templates[state.editor.workout?.templateId ?? ""]);
  const [ask, setAsk] = useState<Ask>(null);
  const [unnamed, setUnnamed] = useState(false);
  const [noting, setNoting] = useState(false);
  const [picking, setPicking] = useState(false);
  // Only worth a button once there is a choice
  const gym = useAppSelector((state) =>
    state.settings.gyms.length > 1 ? state.settings.gyms.find((item) => item.id === state.settings.gymId) : undefined,
  );
  const running = target === "workout";
  const keypad = useAppSelector((state) => state.ui.field !== null);
  const now = useNow(running);
  if (!document) {
    return null;
  }
  const close = () => dispatch(uiSlice.actions.uiChanged({ editor: null, field: null }));
  const open = document.exercises.flatMap((entry) => entry.sets).filter((set) => !set.done).length;

  const finish = () => {
    const finished = workout && finishWorkout(workout, Date.now());
    if (!finished) {
      setAsk("nothing");
      return;
    }
    dispatch(historySlice.actions.saved([finished]));
    dispatch(editorSlice.actions.workoutClosed());
    const templateOfferId = source && changedFrom(source, finished) ? finished.id : null;
    dispatch(uiSlice.actions.uiChanged({ editor: null, tab: "history", historyId: finished.id, templateOfferId }));
  };

  const discard = () => {
    dispatch(editorSlice.actions.workoutClosed());
    close();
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
      title={running ? formatClock((now - (workout?.startedAt ?? now)) / 1000) : m.editor.templateTitle}
      onClose={running ? close : closeTemplate}
      closeIcon={running ? "down" : "close"}
      closeLabel={running ? m.editor.minimise : m.common.cancel}
      action={
        <button
          type="button"
          className="button button--finish button--small"
          onClick={running ? () => (open > 0 ? setAsk("finish") : finish()) : saveTemplate}
        >
          {running ? m.editor.finish : m.editor.saveTemplate}
        </button>
      }
      draggable
      footer={
        <>
          <Toast />
          {keypad ? <Keypad /> : running && <RestBar />}
        </>
      }
    >
      <input
        className="textInput textInput--title"
        aria-label={running ? m.editor.name : m.editor.templateName}
        placeholder={running ? m.editor.name : m.editor.templateName}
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
      {picking && <GymPrompt onClose={() => setPicking(false)} />}
      {document.exercises.length === 0 && <p className="empty">{m.editor.empty}</p>}
      {document.exercises.map((entry, index) => (
        <ExerciseCard key={entry.id} target={target} entry={entry} index={index} />
      ))}
      <button
        type="button"
        className="button button--primary"
        onClick={() => dispatch(uiSlice.actions.uiChanged({ picker: target }))}
      >
        <Icon name="plus" /> {m.editor.addExercise}
      </button>
      {running && (
        <button type="button" className="button button--danger" onClick={() => setAsk("discard")}>
          {m.editor.discard}
        </button>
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
