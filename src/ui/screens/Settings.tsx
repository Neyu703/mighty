import { useRef, useState } from "react";
import { REST_CHOICES } from "../../data/measurements";
import type { StrongFile } from "../../core/strong";
import type { Language, WeightUnit } from "../../core/types";
import { formatClock } from "../../core/units";
import { useFormat, useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { settingsSlice } from "../../store/slices";
import { Prompt } from "../components/Prompt";
import { exportCsv, importStrong, openStrongFile, restoreBackup, saveBackup } from "../dataTransfer";

function FileButton({ label, accept, onText }: { label: string; accept: string; onText: (text: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <button type="button" className="row row--action" onClick={() => input.current?.click()}>
        {label}
      </button>
      <input
        ref={input}
        type="file"
        accept={accept}
        hidden
        onChange={async (event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) {
            onText(await file.text().catch(() => ""));
          }
        }}
      />
    </>
  );
}

export function Settings() {
  const m = useMessages();
  const format = useFormat();
  const dispatch = useAppDispatch();
  const settings = useAppSelector((state) => state.settings);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState<StrongFile | null>(null);
  const change = (changes: Partial<typeof settings>) => dispatch(settingsSlice.actions.settingsChanged(changes));
  const runImport = (file: StrongFile, unit: WeightUnit) => {
    setPending(null);
    setMessage(dispatch(importStrong(file, unit, m)));
  };

  return (
    <>
      <h1 className="pageTitle">{m.settings.title}</h1>
      <h2 className="listTitle">{m.settings.training}</h2>
      <div className="list">
        <label className="row row--static">
          <span className="row__text">{m.settings.unit}</span>
          <select value={settings.unit} onChange={(event) => change({ unit: event.target.value as WeightUnit })}>
            <option value="kg">kg</option>
            <option value="lb">lb</option>
          </select>
        </label>
        <label className="row row--static">
          <span className="row__text">{m.settings.restDefault}</span>
          <select
            value={settings.restSeconds}
            onChange={(event) => change({ restSeconds: Number(event.target.value) })}
          >
            {REST_CHOICES.map((seconds) => (
              <option key={seconds} value={seconds}>
                {seconds === 0 ? m.editor.restOff : formatClock(seconds)}
              </option>
            ))}
          </select>
        </label>
        <label className="row row--static">
          <span className="row__text">{m.settings.sound}</span>
          <input
            type="checkbox"
            role="switch"
            className="switch"
            checked={settings.sound}
            onChange={(event) => change({ sound: event.target.checked })}
          />
        </label>
        <label className="row row--static">
          <span className="row__text">{m.settings.language}</span>
          <select value={settings.language} onChange={(event) => change({ language: event.target.value as Language })}>
            <option value="en">English</option>
            <option value="de">Deutsch</option>
          </select>
        </label>
      </div>
      <h2 className="listTitle">{m.settings.data}</h2>
      <div className="list">
        <button type="button" className="row row--action" onClick={() => void dispatch(saveBackup())}>
          {m.settings.backup}
        </button>
        <FileButton
          label={m.settings.restore}
          accept=".json,application/json"
          onText={(text) => setMessage(dispatch(restoreBackup(text, m)))}
        />
        <FileButton
          label={m.settings.importStrong}
          accept=".csv,text/csv"
          onText={(text) => {
            const file = openStrongFile(text, m);
            if (typeof file === "string") {
              setMessage(file);
            } else if (file.unit === null) {
              setPending(file);
            } else {
              runImport(file, file.unit);
            }
          }}
        />
        <button type="button" className="row row--action" onClick={() => void dispatch(exportCsv())}>
          {m.settings.exportCsv}
        </button>
      </div>
      {message && (
        <p className="notes" role="status">
          {message}
        </p>
      )}
      <p className="hint">
        {settings.lastBackupAt ? m.settings.lastBackup(format.day(settings.lastBackupAt)) : m.settings.neverBackedUp}.{" "}
        {m.settings.dataNote}
      </p>
      <h2 className="listTitle">{m.settings.about}</h2>
      <p className="hint">
        {m.settings.version} {__APP_VERSION__}
      </p>
      <p className="hint">{m.settings.credit}</p>
      {pending && (
        <Prompt title={m.settings.unitTitle} body={m.settings.unitBody} onClose={() => setPending(null)}>
          {(["kg", "lb"] as const).map((unit) => (
            <button key={unit} type="button" className="button" onClick={() => runImport(pending, unit)}>
              {unit}
            </button>
          ))}
          <button type="button" className="button button--quiet" onClick={() => setPending(null)}>
            {m.common.cancel}
          </button>
        </Prompt>
      )}
    </>
  );
}
