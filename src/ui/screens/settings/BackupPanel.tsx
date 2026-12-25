import { useState } from "react";
import { useFormat, useMessages } from "../../../i18n";
import { useAppDispatch, useAppSelector } from "../../../store";
import { ExportSheet } from "../../components/ExportSheet";
import { ImportButton } from "../../components/ImportButton";
import { RestorePoints } from "../../components/RestorePoints";
import { saveBackup } from "../../dataTransfer";

/** Saving, loading and putting back what is on this phone. */
export function BackupPanel() {
  const m = useMessages();
  const format = useFormat();
  const dispatch = useAppDispatch();
  const lastBackupAt = useAppSelector((state) => state.settings.lastBackupAt);
  const [exporting, setExporting] = useState(false);
  return (
    <>
      <div className="list">
        <button type="button" className="row row--action" onClick={() => void dispatch(saveBackup())}>
          {m.settings.backup}
        </button>
        <ImportButton className="row row--action" />
        <button type="button" className="row row--action" onClick={() => setExporting(true)}>
          {m.settings.export}
        </button>
      </div>
      <p className="hint">
        {lastBackupAt ? m.settings.lastBackup(format.day(lastBackupAt)) : m.settings.neverBackedUp}.{" "}
        {m.settings.dataNote}
      </p>
      <RestorePoints />
      {exporting && <ExportSheet onClose={() => setExporting(false)} />}
    </>
  );
}
