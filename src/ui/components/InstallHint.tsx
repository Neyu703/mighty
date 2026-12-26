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

/** Whether the hint is still wanted, and how to close it for good. */
export function useInstallHint(): [wanted: boolean, close: () => void] {
  const [wanted, setWanted] = useState(() => inBrowserTab() && localStorage.getItem(DISMISSED_KEY) === null);
  const close = () => {
    localStorage.setItem(DISMISSED_KEY, "1");
    setWanted(false);
  };
  return [wanted, close];
}

/** Tab and installed app have separate storage on iOS, so people are told before they collect data. */
export function InstallHint({ hasData, onClose }: { hasData: boolean; onClose: () => void }) {
  const m = useMessages();
  const dispatch = useAppDispatch();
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
        <button type="button" className="button button--small button--quiet" onClick={onClose}>
          {m.common.close}
        </button>
      </div>
    </aside>
  );
}
