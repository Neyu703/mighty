import { useLanguage } from "../../i18n";
import type { Input, Label, Row } from "../../settings/define";
import { useAppDispatch, useAppSelector } from "../../store";
import { settingsSlice } from "../../store/slices";
import { ChoiceField } from "./ChoiceField";
import { NumberField } from "./NumberDialog";

export function useText(): (label: Label) => string {
  const language = useLanguage();
  return (label) => label[language];
}

interface SettingRowProps {
  /** Key of the setting the row belongs to. */
  name: string;
  row: Row;
}

/** Renders one registered row with the control its kind calls for. */
export function SettingRow({ name, row }: SettingRowProps) {
  const dispatch = useAppDispatch();
  const settings = useAppSelector((state) => state.settings) as unknown as Record<string, unknown>;
  const text = useText();
  const label = text(row.label);
  const value = row.read(settings[name], settings);
  const change = (input: Input) =>
    dispatch(settingsSlice.actions.settingsChanged({ [name]: row.write(settings[name], input) }));
  const { control } = row;

  if (control.kind === "toggle") {
    return (
      <label className="row row--static">
        <span className="row__text">{label}</span>
        <input
          type="checkbox"
          role="switch"
          className="switch"
          checked={value as boolean}
          onChange={(event) => change(event.target.checked)}
        />
      </label>
    );
  }
  if (control.kind === "choice") {
    return (
      <ChoiceField
        label={label}
        value={value as string}
        options={control.options.map((option) => ({ value: option.value, label: text(option.label) }))}
        onChange={change}
      />
    );
  }
  const field = {
    label,
    value: value as number | null,
    unset: control.unset && text(control.unset),
    clearLabel: control.clear && text(control.clear),
    onChange: change,
  };
  return control.number === "duration" ? (
    <NumberField {...field} kind="duration" />
  ) : (
    <NumberField {...field} kind={control.number} range={control.range} />
  );
}
