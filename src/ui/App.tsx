import { formatClock } from "../core/units";
import { TemplateOffer } from "../features/templateOffer/TemplateOffer";
import { useMessages } from "../i18n";
import { useWakeLock } from "../platform/wakeLock";
import { useUpdate } from "../platform/serviceWorker";
import { useSplashPreference } from "../splash/preference";
import { useAppDispatch, useAppSelector } from "../store";
import { uiSlice, type UiState } from "../store/slices";
import { Icon } from "./components/Icon";
import { InstallHint } from "./components/InstallHint";
import { Toast } from "./components/Toast";
import { useLook } from "./theme";
import { RestWatcher, useNow } from "./components/RestBar";
import { StopwatchWatcher } from "./components/SetTimer";
import { Editor } from "./screens/Editor";
import { ExerciseDetail } from "./screens/ExerciseDetail";
import { ExerciseForm } from "./screens/ExerciseForm";
import { History, WorkoutDetail } from "./screens/History";
import { Picker } from "./screens/Picker";
import { Settings } from "./screens/Settings";
import { Start } from "./screens/Start";
import { WorkoutSummary } from "./screens/WorkoutSummary";
import { ExerciseList } from "./components/ExerciseList";

const TABS: UiState["tab"][] = ["workout", "history", "exercises", "settings"];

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

export function App() {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const ui = useAppSelector((state) => state.ui);
  const running = useAppSelector((state) => state.editor.workout !== null);
  const hasData = useAppSelector((state) => Object.keys(state.history).length > 0);
  const update = useUpdate();
  const keepAwake = useAppSelector((state) => state.settings.keepAwake);
  useWakeLock(running && keepAwake);
  useLook();
  useSplashPreference(running);

  return (
    <>
      <RestWatcher />
      <StopwatchWatcher />
      <main className="page" key={ui.tab}>
        {update && !running && (
          <div className="banner">
            <span>{m.app.updateReady}</span>
            <button type="button" className="button button--small" onClick={update}>
              {m.app.update}
            </button>
          </div>
        )}
        {!running && <InstallHint hasData={hasData} />}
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
      {ui.summaryId && <WorkoutSummary workoutId={ui.summaryId} />}
      {ui.templateOfferId && !ui.summaryId && <TemplateOffer workoutId={ui.templateOfferId} />}
      {ui.editor && <Editor target={ui.editor} />}
      {ui.picker && <Picker target={ui.picker} />}
      {ui.exerciseId && <ExerciseDetail exerciseId={ui.exerciseId} />}
      {ui.form && <ExerciseForm {...ui.form} />}
      {!ui.editor && <Toast />}
    </>
  );
}
