import { useState } from "react";
import { FORMATS, lossesOf } from "../../core/formats";
import { DEFAULT_SETTINGS, SETTING_SECTIONS } from "../../core/settings";
import { resolveTheme, SYSTEM_THEME } from "../../core/theme";
import { GymPrompt } from "../../features/gyms/GymPrompt";
import { signalEnd } from "../../platform/signal";
import { unlockSound } from "../../platform/sound";
import { useFormat, useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectWorkouts } from "../../store/selectors";
import { settingsSlice } from "../../store/slices";
import { ImportButton } from "../components/ImportButton";
import { RestorePoints } from "../components/RestorePoints";
import { Icon } from "../components/Icon";
import { Prompt } from "../components/Prompt";
import { SettingRow, useText } from "../components/SettingRow";
import { ThemeEditor } from "./ThemeEditor";
import { exportCsv, saveBackup } from "../dataTransfer";

export function Settings() {
  const m = useMessages();
  const format = useFormat();
  const dispatch = useAppDispatch();
  const settings = useAppSelector((state) => state.settings);
  const workouts = useAppSelector(selectWorkouts);
  const [exporting, setExporting] = useState<"strong" | "hevy" | null>(null);
  const [query, setQuery] = useState("");
  const [advanced, setAdvanced] = useState<string[]>([]);
  const [theming, setTheming] = useState(false);
  const [picking, setPicking] = useState(false);
  const gymName = settings.gyms.find((gym) => gym.id === settings.gymId)?.name;
  const text = useText();
  const needle = query.trim().toLowerCase();
  const themeName =
    settings.themeId === SYSTEM_THEME
      ? m.theme.system
      : resolveTheme(settings.themeId, settings.customThemes, true).name;
  const defaults = DEFAULT_SETTINGS as unknown as Record<string, unknown>;
  const current = settings as unknown as Record<string, unknown>;
  const differs = (key: string) => JSON.stringify(current[key]) !== JSON.stringify(defaults[key]);
  const reset = (keys: string[]) => {
    const changes = Object.fromEntries(keys.map((key) => [key, defaults[key]]));
    dispatch(settingsSlice.actions.settingsChanged(changes));
  };
  return (
    <>
      <h1 className="pageTitle">{m.settings.title}</h1>
      <input
        type="search"
        className="textInput"
        aria-label={m.prefs.search}
        placeholder={m.prefs.search}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {SETTING_SECTIONS.map(({ id, title, fields }) => {
        const all = Object.entries(fields).flatMap(([name, field]) => field.rows.map((row) => ({ name, row })));
        const open = advanced.includes(id);
        const shown = all.filter(({ row }) =>
          needle ? text(row.label).toLowerCase().includes(needle) : open || !row.advanced,
        );
        if (shown.length === 0) {
          return null;
        }
        return (
          <section key={id} className="group">
            <h2 className="listTitle">{text(title)}</h2>
            <div className="list">
              {id === "look" && !needle && (
                <button type="button" className="row" onClick={() => setTheming(true)}>
                  <span className="row__text">{m.theme.title}</span>
                  <span className="hint">{themeName}</span>
                  <Icon name="chevron" />
                </button>
              )}
              {id === "plates" && !needle && (
                <button type="button" className="row" onClick={() => setPicking(true)}>
                  <span className="row__text">{m.gyms.title}</span>
                  <span className="hint">{gymName}</span>
                  <Icon name="chevron" />
                </button>
              )}
              {shown.map(({ name, row }) => (
                <SettingRow key={`${name}-${row.id}`} name={name} row={row} />
              ))}
              {id === "training" && !needle && (
                <button
                  type="button"
                  className="row row--action"
                  disabled={!settings.sound && !settings.restFlash}
                  onClick={() => {
                    unlockSound();
                    signalEnd(settings);
                  }}
                >
                  {m.settings.testSignal}
                </button>
              )}
            </div>
            {!needle && (
              <div className="group__actions">
                {all.some(({ row }) => row.advanced) && (
                  <button
                    type="button"
                    className="button button--quiet button--small"
                    aria-expanded={open}
                    onClick={() => setAdvanced(open ? advanced.filter((item) => item !== id) : [...advanced, id])}
                  >
                    {open ? m.prefs.less : m.prefs.more}
                  </button>
                )}
                {all.some(({ name }) => differs(name)) && (
                  <button
                    type="button"
                    className="button button--quiet button--small group__reset"
                    onClick={() => reset(all.map(({ name }) => name))}
                  >
                    {m.prefs.reset}
                  </button>
                )}
              </div>
            )}
          </section>
        );
      })}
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
      <RestorePoints />
      <h2 className="listTitle">{m.settings.about}</h2>
      <p className="hint">
        {m.settings.version} {__APP_VERSION__} · {format.day(__BUILD_TIME__)}
      </p>
      <p className="hint">{m.settings.credit}</p>
      {picking && <GymPrompt onClose={() => setPicking(false)} />}
      {theming && <ThemeEditor onClose={() => setTheming(false)} />}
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
