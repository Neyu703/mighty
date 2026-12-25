import { useState } from "react";
import { APP_NAME } from "../../config/app";
import { useMessages } from "../../i18n";
import { useAppDispatch } from "../../store";
import { saveBackup } from "../dataTransfer";

const DISMISSED_KEY = "installHintDismissed";

/** A phone browser tab, as opposed to the app started from the home screen. */
const inBrowserTab = (): boolean =>
  window.matchMedia("(pointer: coarse)").matches &&
  !window.matchMedia("(display-mode: standalone)").matches &&
  !(navigator as Navigator & { standalone?: boolean }).standalone;

/** Tab and installed app have separate storage on iOS, so people are told before they collect data. */
export function InstallHint({ hasData }: { hasData: boolean }) {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const [shown, setShown] = useState(() => inBrowserTab() && localStorage.getItem(DISMISSED_KEY) === null);
  if (!shown) {
    return null;
  }
  return (
    <aside className="card">
      <h2 className="card__title">{m.install.title(APP_NAME)}</h2>
      <p className="hint">{m.install.steps}</p>
      <p className="hint">{hasData ? m.install.move : m.install.importAfter}</p>
      <div className="card__actions">
        {hasData && (
          <button type="button" className="button button--small" onClick={() => void dispatch(saveBackup())}>
            {m.settings.backup}
          </button>
        )}
        <button
          type="button"
          className="button button--small button--quiet"
          onClick={() => {
            localStorage.setItem(DISMISSED_KEY, "1");
            setShown(false);
          }}
        >
          {m.common.close}
        </button>
      </div>
    </aside>
  );
}
