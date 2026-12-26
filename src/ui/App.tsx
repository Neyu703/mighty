import { useLayoutEffect, useRef, useState } from "react";
import { ResumeBar } from "../features/resume/ResumeBar";
import { Welcome } from "../features/welcome/Welcome";
import { TemplateOffer } from "../features/templateOffer/TemplateOffer";
import { useMessages } from "../i18n";
import { useWakeLock } from "../platform/wakeLock";
import { useUpdate } from "../platform/serviceWorker";
import { useSplashPreference } from "../splash/preference";
import { useAppDispatch, useAppSelector } from "../store";
import { uiSlice, type UiState } from "../store/slices";
import { Icon } from "./components/Icon";
import { InstallHint, useInstallHint } from "./components/InstallHint";
import { Toast } from "./components/Toast";
import { useLook } from "./theme";
import { RestWatcher } from "./components/RestBar";
import { StopwatchWatcher } from "./components/SetTimer";
import { Editor } from "./screens/Editor";
import { ExerciseDetail } from "./screens/ExerciseDetail";
import { ExerciseForm } from "./screens/ExerciseForm";
import { History } from "./screens/History";
import { WorkoutDetail } from "./screens/WorkoutDetail";
import { Picker } from "./screens/Picker";
import { Settings } from "./screens/Settings";
import { Start } from "./screens/Start";
import { WorkoutSummary } from "./screens/WorkoutSummary";
import { ExerciseList } from "./components/ExerciseList";
import { slidingPill } from "../shared/ui/slidingPill";

const TABS: UiState["tab"][] = ["workout", "history", "exercises", "settings"];

export function App() {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const ui = useAppSelector((state) => state.ui);
  const running = useAppSelector((state) => state.editor.workout !== null);
  const hasData = useAppSelector((state) => Object.keys(state.history).length > 0);
  const update = useUpdate();
  const [hintWanted, closeHint] = useInstallHint();
  const hinting = hintWanted && !running;
  const keepAwake = useAppSelector((state) => state.settings.keepAwake);
  useWakeLock(running && keepAwake);
  useLook();
  useSplashPreference(running);
  // Each tab keeps its own scroll position
  const scrolled = useRef<Partial<Record<UiState["tab"], number>>>({});
  useLayoutEffect(() => {
    // In braces: newer browsers return a promise, which React would take for a cleanup function
    void window.scrollTo(0, scrolled.current[ui.tab] ?? 0);
  }, [ui.tab]);
  // The side the chosen tab sits on, for the page to come in from
  const [side, setSide] = useState<"left" | "right">("right");
  const showTab = (tab: UiState["tab"]) => {
    if (tab === ui.tab) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    scrolled.current[ui.tab] = window.scrollY;
    setSide(TABS.indexOf(tab) < TABS.indexOf(ui.tab) ? "left" : "right");
    dispatch(uiSlice.actions.uiChanged({ tab }));
  };

  return (
    <>
      <RestWatcher />
      <StopwatchWatcher />
      <main
        className={`page page--from-${side}${ui.tab === "history" || ui.tab === "exercises" ? " page--wide" : ""}`}
        key={ui.tab}
      >
        {update && !running && (
          <div className="banner">
            <span>{m.app.updateReady}</span>
            <button type="button" className="button button--small" onClick={update}>
              {m.app.update}
            </button>
          </div>
        )}
        {hinting && ui.tab === "workout" && <InstallHint hasData={hasData} onClose={closeHint} />}
        {/* With data the hint offers the backup itself */}
        {ui.tab === "workout" && <Start remindBackup={!(hinting && hasData)} />}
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
        <nav className="tabBar" ref={slidingPill}>
          {TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              className="tabBar__tab"
              aria-current={ui.tab === tab ? "page" : undefined}
              onClick={() => showTab(tab)}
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
      <Welcome />
    </>
  );
}
