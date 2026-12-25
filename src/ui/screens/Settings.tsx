import { useState } from "react";
import { REST_CHOICES } from "../../data/measurements";
import { FORMATS, lossesOf } from "../../core/formats";
import type { Language, Theme, WeightUnit } from "../../core/types";
import { formatClock } from "../../core/units";
import { useFormat, useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectWorkouts } from "../../store/selectors";
import { settingsSlice } from "../../store/slices";
import { ImportButton } from "../components/ImportButton";
import { Prompt } from "../components/Prompt";
import { exportCsv, saveBackup } from "../dataTransfer";

export function Settings() {
  const m = useMessages();
  const format = useFormat();
  const dispatch = useAppDispatch();
  const settings = useAppSelector((state) => state.settings);
  const workouts = useAppSelector(selectWorkouts);
  const [exporting, setExporting] = useState<"strong" | "hevy" | null>(null);
  const change = (changes: Partial<typeof settings>) => dispatch(settingsSlice.actions.settingsChanged(changes));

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
          <span className="row__text">{m.settings.theme}</span>
          <select value={settings.theme} onChange={(event) => change({ theme: event.target.value as Theme })}>
            {(["dark", "light", "auto"] as const).map((theme) => (
              <option key={theme} value={theme}>
                {m.settings.themes[theme]}
              </option>
            ))}
          </select>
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
        <ImportButton className="row row--action" />
        {(["strong", "hevy"] as const).map((format) => (
          <button key={format} type="button" className="row row--action" onClick={() => setExporting(format)}>
            {m.settings.exportFor(FORMATS[format].name)}
          </button>
        ))}
      </div>
      <p className="hint">
        {settings.lastBackupAt ? m.settings.lastBackup(format.day(settings.lastBackupAt)) : m.settings.neverBackedUp}.{" "}
        {m.settings.dataNote}
      </p>
      <h2 className="listTitle">{m.settings.about}</h2>
      <p className="hint">
        {m.settings.version} {__APP_VERSION__} · {format.day(__BUILD_TIME__)}
      </p>
      <p className="hint">{m.settings.credit}</p>
      {exporting && (
        <Prompt
          title={m.settings.exportFor(FORMATS[exporting].name)}
          body={
            lossesOf(workouts, FORMATS[exporting]).length > 0
              ? m.settings.exportLoses(
                  lossesOf(workouts, FORMATS[exporting])
                    .map((loss) => m.settings.losses[loss])
                    .join(", "),
                )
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
