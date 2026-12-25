import type { SettingEntry } from "../../data/settingsList";
import { WEIGHT_STEPS } from "../../data/progression";
import type { Settings } from "../../core/settings";
import { useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { settingsSlice } from "../../store/slices";
import { ChoiceField } from "./ChoiceField";
import { NumberField } from "./NumberDialog";

export function useSettingLabel(): (entry: SettingEntry) => string {
  const m = useMessages();
  return (entry) => {
    if (entry.kind === "typeRest") {
      return m.prefs.restFor(m.editor.types[entry.type]);
    }
    if (entry.kind === "step") {
      return m.prefs.stepFor(m.equipment[entry.equipment]);
    }
    return m.prefs.labels[entry.key];
  };
}

/** Renders one entry of the settings list with the control its kind calls for. */
export function SettingRow({ entry }: { entry: SettingEntry }) {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const settings = useAppSelector((state) => state.settings);
  const label = useSettingLabel()(entry);
  const change = (changes: Partial<Settings>) => dispatch(settingsSlice.actions.settingsChanged(changes));

  if (entry.kind === "toggle") {
    return (
      <label className="row row--static">
        <span className="row__text">{label}</span>
        <input
          type="checkbox"
          role="switch"
          className="switch"
          checked={settings[entry.key]}
          onChange={(event) => change({ [entry.key]: event.target.checked })}
        />
      </label>
    );
  }
  if (entry.kind === "choice") {
    return (
      <ChoiceField
        label={label}
        value={settings[entry.key] as string}
        options={entry.options.map((value) => ({ value, label: m.prefs.options[value] ?? value }))}
        onChange={(value) => change({ [entry.key]: value })}
      />
    );
  }
  if (entry.kind === "duration") {
    return (
      <NumberField
        label={label}
        kind="duration"
        value={settings.restSeconds}
        onChange={(value) => change({ restSeconds: value ?? 0 })}
      />
    );
  }
  if (entry.kind === "integer") {
    return (
      <NumberField
        label={label}
        kind="integer"
        value={settings[entry.key] || null}
        unset={m.prefs.auto}
        clearLabel={m.prefs.auto}
        onChange={(value) => change({ [entry.key]: value ?? 0 })}
      />
    );
  }
  if (entry.kind === "typeRest") {
    const { [entry.type]: own, ...others } = settings.restByType;
    return (
      <NumberField
        label={label}
        kind="duration"
        value={own ?? null}
        unset={m.prefs.default}
        clearLabel={m.prefs.default}
        onChange={(value) => change({ restByType: value === null ? others : { ...others, [entry.type]: value } })}
      />
    );
  }
  const { [entry.equipment]: own, ...others } = settings.steps;
  return (
    <NumberField
      label={label}
      kind="decimal"
      value={own ?? WEIGHT_STEPS[entry.equipment][settings.unit]}
      clearLabel={m.prefs.default}
      onChange={(value) => change({ steps: value ? { ...others, [entry.equipment]: value } : others })}
    />
  );
}
