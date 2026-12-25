import { backupDue } from "../../core/backup";
import { useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectWorkouts } from "../../store/selectors";
import { settingsSlice } from "../../store/slices";
import { saveBackup } from "../dataTransfer";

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
    <section className="card" aria-label={m.backupReminder.title}>
      <h2 className="card__title">{m.backupReminder.title}</h2>
      <p className="hint">{m.backupReminder.body(due)}</p>
      <div className="card__actions">
        <button type="button" className="button button--primary" onClick={() => void dispatch(saveBackup())}>
          {m.backupReminder.save}
        </button>
        <button
          type="button"
          className="button button--quiet"
          onClick={() => dispatch(settingsSlice.actions.settingsChanged({ backupPostponedAt: Date.now() }))}
        >
          {m.backupReminder.later}
        </button>
      </div>
    </section>
  );
}
