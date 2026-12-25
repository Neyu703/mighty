import { useState } from "react";
import { useStore } from "react-redux";
import { lossesOf, TARGETS, TARGET_IDS, type TargetId } from "../../core/formats";
import { useMessages } from "../../i18n";
import { useAppDispatch, type RootState } from "../../store";
import { exportCsv, logFor, saveBackup } from "../dataTransfer";
import { Icon } from "./Icon";
import { Sheet } from "./Sheet";

/** "mighty" is the full backup, everything else a tracker's file layout. */
type Choice = "mighty" | TargetId;

const CHOICES: Choice[] = ["mighty", ...TARGET_IDS];

/** One entry for everything that can go out: asks where the data should go and says what gets lost. */
export function ExportSheet({ onClose }: { onClose: () => void }) {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const [choice, setChoice] = useState<Choice>("mighty");
  // The sheet is modal, so nothing can change the history while it is open
  const state = useStore<RootState>().getState();
  const empty = Object.keys(state.history).length === 0;
  const losses = choice === "mighty" ? [] : lossesOf(logFor(state, choice), TARGETS[choice].format);

  return (
    <Sheet
      title={m.settings.export}
      onClose={onClose}
      closeIcon="close"
      closeLabel={m.common.cancel}
      footer={
        <button
          type="button"
          className="button button--primary"
          disabled={choice !== "mighty" && empty}
          onClick={() => {
            void dispatch(choice === "mighty" ? saveBackup() : exportCsv(choice));
            onClose();
          }}
        >
          {m.settings.export}
        </button>
      }
    >
      <h3 className="listTitle">{m.settings.exportQuestion}</h3>
      <p className="hint" aria-live="polite">
        {choice === "mighty"
          ? m.settings.exportAll
          : empty
            ? m.settings.exportNothing
            : losses.length > 0
              ? m.settings.exportLoses(losses.map((loss) => m.settings.losses[loss]).join(", "))
              : m.settings.exportComplete}
      </p>
      <ul className="list">
        {CHOICES.map((id) => (
          <li key={id}>
            <button type="button" className="row" aria-pressed={choice === id} onClick={() => setChoice(id)}>
              <span className="row__text">
                {m.settings.targets[id].name}
                <small>{m.settings.targets[id].hint}</small>
              </span>
              {choice === id && <Icon name="check" />}
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
