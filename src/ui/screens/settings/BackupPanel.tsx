import { useState } from "react";
import { FORMATS, lossesOf } from "../../../core/formats";
import { useFormat, useMessages } from "../../../i18n";
import { useAppDispatch, useAppSelector } from "../../../store";
import { selectWorkouts } from "../../../store/selectors";
import { ImportButton } from "../../components/ImportButton";
import { Prompt } from "../../components/Prompt";
import { RestorePoints } from "../../components/RestorePoints";
import { exportCsv, saveBackup } from "../../dataTransfer";

/** Saving, loading and putting back what is on this phone. */
export function BackupPanel() {
  const m = useMessages();
  const format = useFormat();
  const dispatch = useAppDispatch();
  const lastBackupAt = useAppSelector((state) => state.settings.lastBackupAt);
  const workouts = useAppSelector(selectWorkouts);
  const [exporting, setExporting] = useState<"strong" | "hevy" | null>(null);
  const losses = exporting ? lossesOf(workouts, FORMATS[exporting]) : [];
  return (
    <>
      <div className="list">
        <button type="button" className="row row--action" onClick={() => void dispatch(saveBackup())}>
          {m.settings.backup}
        </button>
        <ImportButton className="row row--action" />
        {(["strong", "hevy"] as const).map((app) => (
          <button key={app} type="button" className="row row--action" onClick={() => setExporting(app)}>
            {m.settings.exportFor(FORMATS[app].name)}
          </button>
        ))}
      </div>
      <p className="hint">
        {lastBackupAt ? m.settings.lastBackup(format.day(lastBackupAt)) : m.settings.neverBackedUp}.{" "}
        {m.settings.dataNote}
      </p>
      <RestorePoints />
      {exporting && (
        <Prompt
          title={m.settings.exportFor(FORMATS[exporting].name)}
          body={
            losses.length > 0
              ? m.settings.exportLoses(losses.map((loss) => m.settings.losses[loss]).join(", "))
              : m.settings.exportComplete
          }
          onClose={() => setExporting(null)}
        >
          <button
            type="button"
            className="button button--primary"
            onClick={() => {
              void dispatch(exportCsv(exporting));
              setExporting(null);
            }}
          >
            {m.settings.export}
          </button>
          <button type="button" className="button" onClick={() => setExporting(null)}>
            {m.common.cancel}
          </button>
        </Prompt>
      )}
    </>
  );
}
