import { useState } from "react";
import { APP_NAME } from "../../config/app";
import { needsSetup } from "../../core/firstStart";
import { useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { settingsSlice } from "../../store/slices";
import { ImportButton } from "../../ui/components/ImportButton";
import { Sheet } from "../../ui/components/Sheet";
import "./welcome.scss";

const DONE_KEY = "welcomeDone";

const installed = (): boolean =>
  window.matchMedia("(display-mode: standalone)").matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

const LANGUAGES = [
  ["en", "English"],
  ["de", "Deutsch"],
] as const;

/** Two skippable screens before the first workout: language and unit, then old data. */
export function Welcome() {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const language = useAppSelector((state) => state.settings.language);
  const unit = useAppSelector((state) => state.settings.unit);
  const workouts = useAppSelector((state) => Object.keys(state.history).length);
  const stored = useAppSelector(
    (state) =>
      Object.keys(state.history).length +
      Object.keys(state.templates).length +
      Object.keys(state.exercises).length +
      Object.keys(state.body).length,
  );
  // Decided once, so that an import does not take the screen away
  const [open, setOpen] = useState(() =>
    needsSetup({ installed: installed(), dismissed: localStorage.getItem(DONE_KEY) !== null, stored }),
  );
  const [step, setStep] = useState<"basics" | "data">("basics");
  if (!open) {
    return null;
  }
  const finish = () => {
    localStorage.setItem(DONE_KEY, "1");
    setOpen(false);
  };

  return (
    <Sheet
      title={m.welcome.title(APP_NAME)}
      closeIcon="close"
      closeLabel={m.welcome.skip}
      onClose={finish}
      footer={
        <button
          type="button"
          className="button button--primary"
          onClick={() => (step === "basics" ? setStep("data") : finish())}
        >
          {step === "basics" ? m.welcome.next : m.welcome.start}
        </button>
      }
    >
      {step === "basics" ? (
        <div className="welcome" key="basics">
          <h3 className="listTitle">{m.welcome.language}</h3>
          <div className="chips" role="radiogroup" aria-label={m.welcome.language}>
            {LANGUAGES.map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="radio"
                className="chip"
                aria-checked={language === value || (language === "auto" && m.welcome.code === value)}
                onClick={() => dispatch(settingsSlice.actions.settingsChanged({ language: value }))}
              >
                {label}
              </button>
            ))}
          </div>
          <h3 className="listTitle">{m.welcome.unit}</h3>
          <div className="chips" role="radiogroup" aria-label={m.welcome.unit}>
            {(["kg", "lb"] as const).map((value) => (
              <button
                key={value}
                type="button"
                role="radio"
                className="chip"
                aria-checked={unit === value}
                onClick={() => dispatch(settingsSlice.actions.settingsChanged({ unit: value }))}
              >
                {value}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="welcome" key="data">
          <p>{m.welcome.data}</p>
          <ImportButton className="button" />
          {workouts > 0 && <p role="status">{m.welcome.imported(workouts)}</p>}
        </div>
      )}
    </Sheet>
  );
}
