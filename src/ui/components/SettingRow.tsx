import { useLanguage } from "../../i18n";
import type { Input, Label, Row } from "../../settings/define";
import { useAppDispatch, useAppSelector } from "../../store";
import { settingsSlice } from "../../store/slices";
import { ChoiceField } from "./ChoiceField";
import { NumberField } from "./NumberField";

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
  const inPounds = useAppSelector((state) => state.settings.unit) === "lb";
  const pounds = inPounds && row.control.kind === "choice" ? row.control.pounds : undefined;
  const label = text(pounds?.label ?? row.label);
  const value = row.read(settings[name], settings);
  const change = (input: Input) =>
    dispatch(settingsSlice.actions.settingsChanged({ [name]: row.write(settings[name], input) }));
  const { control } = row;
  const lengthUnit = useAppSelector((state) => state.settings.lengthUnit);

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
        options={(pounds?.options ?? control.options).map((option) => ({
          value: option.value,
          label: text(option.label),
        }))}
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
  if (control.number === "duration") {
    return <NumberField {...field} kind="duration" />;
  }
  if (control.number === "height") {
    return lengthUnit === "in" ? (
      <NumberField {...field} kind="height" range={control.range!} />
    ) : (
      <NumberField {...field} label={`${label} (cm)`} kind="integer" range={control.range} />
    );
  }
  return <NumberField {...field} kind={control.number} range={control.range} />;
}
