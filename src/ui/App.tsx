import { useEffect, useRef } from "react";
import { formatClock } from "../core/units";
import { useMessages } from "../i18n";
import { useWakeLock } from "../platform/wakeLock";
import { useUpdate } from "../platform/serviceWorker";
import { useAppDispatch, useAppSelector } from "../store";
import { editorSlice, uiSlice, type UiState } from "../store/slices";
import { Icon } from "./components/Icon";
import { RestWatcher, useNow } from "./components/RestBar";
import { Editor } from "./screens/Editor";
import { ExerciseDetail } from "./screens/ExerciseDetail";
import { ExerciseForm } from "./screens/ExerciseForm";
import { History, WorkoutDetail } from "./screens/History";
import { Picker } from "./screens/Picker";
import { Settings } from "./screens/Settings";
import { Start } from "./screens/Start";
import { ExerciseList } from "./components/ExerciseList";

const TABS: UiState["tab"][] = ["workout", "history", "exercises", "settings"];
const TOAST_MS = 5000;

function ResumeBar() {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const workout = useAppSelector((state) => state.editor.workout);
  const rest = useAppSelector((state) => state.editor.rest);
  const now = useNow(workout !== null);
  if (!workout) {
    return null;
  }
  return (
    <button
      type="button"
      className="resumeBar"
      onClick={() => dispatch(uiSlice.actions.uiChanged({ editor: "workout" }))}
    >
      <span className="resumeBar__name">{workout.name}</span>
      <span>
        {rest
          ? `${m.rest.label} ${formatClock(Math.ceil((rest.endsAt - now) / 1000))}`
          : formatClock((now - workout.startedAt) / 1000)}
      </span>
      <span className="resumeBar__action">{m.app.resume}</span>
    </button>
  );
}

/** Lives in a manual popover so it shows above open sheets. */
function Toast() {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const toast = useAppSelector((state) => state.ui.toast);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!toast) {
      return undefined;
    }
    ref.current?.showPopover?.();
    const timer = setTimeout(() => dispatch(uiSlice.actions.uiChanged({ toast: null })), TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast, dispatch]);
  if (!toast) {
    return null;
  }
  return (
    <div ref={ref} popover="manual" className="toast" role="status">
      <span>{toast.kind === "message" ? toast.text : m.editor.setRemoved}</span>
      {toast.kind === "setRemoved" && (
        <button
          type="button"
          className="toast__action"
          onClick={() => {
            dispatch(editorSlice.actions.setRestored(toast));
            dispatch(uiSlice.actions.uiChanged({ toast: null }));
          }}
        >
          {m.common.undo}
        </button>
      )}
    </div>
  );
}

export function App() {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const ui = useAppSelector((state) => state.ui);
  const running = useAppSelector((state) => state.editor.workout !== null);
  const language = useAppSelector((state) => state.settings.language);
  const update = useUpdate();
  useWakeLock(running);
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return (
    <>
      <RestWatcher />
      <main className="page">
        {update && !running && (
          <div className="banner">
            <span>{m.app.updateReady}</span>
            <button type="button" className="button button--small" onClick={update}>
              {m.app.update}
            </button>
          </div>
        )}
        {ui.tab === "workout" && <Start />}
        {ui.tab === "history" && <History />}
        {ui.tab === "exercises" && (
          <>
            <h1 className="pageTitle">{m.exercises.title}</h1>
            <ExerciseList onPick={({ id }) => dispatch(uiSlice.actions.uiChanged({ exerciseId: id }))} />
          </>
        )}
        {ui.tab === "settings" && <Settings />}
      </main>
      <div className="dock">
        <ResumeBar />
        <nav className="tabBar">
          {TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              className="tabBar__tab"
              aria-current={ui.tab === tab ? "page" : undefined}
              onClick={() => {
                dispatch(uiSlice.actions.uiChanged({ tab }));
                window.scrollTo(0, 0);
              }}
            >
              <Icon name={tab} />
              <span>{m.tabs[tab]}</span>
            </button>
          ))}
        </nav>
      </div>
      {/* Order matters: later dialogs stack above earlier ones */}
      {ui.historyId && <WorkoutDetail workoutId={ui.historyId} />}
      {ui.editor && <Editor target={ui.editor} />}
      {ui.picker && <Picker target={ui.picker} />}
      {ui.exerciseId && <ExerciseDetail exerciseId={ui.exerciseId} />}
      {ui.form && <ExerciseForm {...ui.form} />}
      <Toast />
    </>
  );
}
