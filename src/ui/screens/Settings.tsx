import { useState } from "react";
import { SETTING_GROUPS, SETTINGS_LIST, type SettingEntry, type SettingGroup } from "../../data/settingsList";
import { FORMATS, lossesOf } from "../../core/formats";
import { DEFAULT_SETTINGS } from "../../core/settings";
import { resolveTheme, SYSTEM_THEME } from "../../core/theme";
import { useFormat, useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { selectWorkouts } from "../../store/selectors";
import { settingsSlice } from "../../store/slices";
import { ImportButton } from "../components/ImportButton";
import { Icon } from "../components/Icon";
import { Prompt } from "../components/Prompt";
import { SettingRow, useSettingLabel } from "../components/SettingRow";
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
  const [advanced, setAdvanced] = useState<SettingGroup[]>([]);
  const [theming, setTheming] = useState(false);
  const labelOf = useSettingLabel();
  const needle = query.trim().toLowerCase();
  const themeName =
    settings.themeId === SYSTEM_THEME
      ? m.theme.system
      : resolveTheme(settings.themeId, settings.customThemes, true).name;
  const reset = (entries: SettingEntry[]) => {
    const changes = Object.fromEntries(entries.map((entry) => [entry.key, DEFAULT_SETTINGS[entry.key]]));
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
      {SETTING_GROUPS.map((group) => {
        const all = SETTINGS_LIST.filter((entry) => entry.group === group);
        const open = advanced.includes(group);
        const shown = all.filter((entry) =>
          needle ? labelOf(entry).toLowerCase().includes(needle) : open || !entry.advanced,
        );
        if (shown.length === 0) {
          return null;
        }
        return (
          <section key={group} className="group">
            <h2 className="listTitle">{m.prefs.groups[group]}</h2>
            <div className="list">
              {group === "look" && !needle && (
                <button type="button" className="row" onClick={() => setTheming(true)}>
                  <span className="row__text">{m.theme.title}</span>
                  <span className="hint">{themeName}</span>
                  <Icon name="chevron" />
                </button>
              )}
              {shown.map((entry, index) => (
                <SettingRow key={`${entry.key}-${index}`} entry={entry} />
              ))}
            </div>
            {!needle && (
              <div className="group__actions">
                {all.some((entry) => entry.advanced) && (
                  <button
                    type="button"
                    className="button button--quiet button--small"
                    aria-expanded={open}
                    onClick={() => setAdvanced(open ? advanced.filter((item) => item !== group) : [...advanced, group])}
                  >
                    {open ? m.prefs.less : m.prefs.more}
                  </button>
                )}
                {open && (
                  <button type="button" className="button button--quiet button--small" onClick={() => reset(all)}>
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
      <h2 className="listTitle">{m.settings.about}</h2>
      <p className="hint">
        {m.settings.version} {__APP_VERSION__} · {format.day(__BUILD_TIME__)}
      </p>
      <p className="hint">{m.settings.credit}</p>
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
