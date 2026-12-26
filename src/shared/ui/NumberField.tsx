import { useState } from "react";
import { formatClock } from "../number";
import { DurationDialog, type DurationDialogProps, type DurationLabels } from "./DurationDialog";
import { HeightInput, type HeightInputProps } from "./HeightInput";
import { NumberInput, type NumberInputProps } from "./NumberInput";

export interface NumberLabels extends DurationLabels {
  /** The decimal sign of the language. */
  decimalSign: string;
  /** Names what a number may be. */
  range: (min: number | string, max: number | string) => string;
  feet: string;
  inches: string;
}

type NumberFieldProps = { labels: NumberLabels } & (
  | (Omit<DurationDialogProps, "onClose" | "title" | "onSubmit" | "labels"> & {
      kind: "duration";
      label: string;
      /** Text shown while no value is set. */
      unset?: string;
      onChange: (value: number | null) => void;
      stacked?: boolean;
      live?: boolean;
    })
  | Omit<NumberInputProps, "decimalSign" | "rangeText">
  | (Omit<HeightInputProps, "feetLabel" | "inchesLabel" | "rangeText"> & { kind: "height" })
);

/** One number of a list or form: typed on the phone's number pad, a duration on wheels. */
export function NumberField({ labels, ...field }: NumberFieldProps) {
  if (field.kind === "duration") {
    return <DurationField {...field} labels={labels} />;
  }
  if (field.kind === "height") {
    return <HeightInput {...field} feetLabel={labels.feet} inchesLabel={labels.inches} rangeText={labels.range} />;
  }
  return <NumberInput {...field} decimalSign={labels.decimalSign} rangeText={labels.range} />;
}

type DurationFieldProps = Extract<NumberFieldProps, { kind: "duration" }>;

function DurationField(props: DurationFieldProps) {
  const { label, unset, onChange, stacked, value, clearLabel, hours, labels } = props;
  const [open, setOpen] = useState(false);
  const text = value === null ? (unset ?? "–") : formatClock(value);
  return (
    <>
      <div className={stacked ? "field" : "row row--static"}>
        <span className={stacked ? "" : "row__text"}>{label}</span>
        <button type="button" className="pickerButton" aria-label={`${label}: ${text}`} onClick={() => setOpen(true)}>
          {text}
        </button>
      </div>
      {open && (
        <DurationDialog
          title={label}
          value={value}
          clearLabel={clearLabel}
          hours={hours}
          labels={labels}
          onClose={() => setOpen(false)}
          onSubmit={onChange}
        />
      )}
    </>
  );
}
