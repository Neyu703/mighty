import { backupDue } from "../../core/backup";
import { useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectWorkouts } from "../../store/selectors";
import { settingsSlice } from "../../store/slices";
import { saveBackup } from "../dataTransfer";
import { Icon } from "./Icon";

/** Card on the start screen while enough has happened since the last backup. */
export function BackupReminder() {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const settings = useAppSelector((state) => state.settings);
  const workouts = useAppSelector(selectWorkouts);
  const due = backupDue(settings, workouts, Date.now());
  if (due === null) {
    return null;
  }
  return (
    <section className="backupNotice" aria-label={m.backupReminder.title}>
      <p className="hint">{m.backupReminder.body(due)}</p>
      <button type="button" className="button button--small" onClick={() => void dispatch(saveBackup())}>
        {m.backupReminder.save}
      </button>
      <button
        type="button"
        className="iconButton"
        aria-label={m.backupReminder.later}
        title={m.backupReminder.later}
        onClick={() => dispatch(settingsSlice.actions.settingsChanged({ backupPostponedAt: Date.now() }))}
      >
        <Icon name="close" />
      </button>
    </section>
  );
}
