import { useState } from "react";
import { formatClock, parseClock } from "../number";
import { ERASE, KeyGrid } from "./KeyGrid";
import { NumberInput, type NumberInputProps } from "./NumberInput";
import { Prompt } from "./Prompt";

const QUICK_DURATIONS = [60, 90, 120, 180];
const DURATION_STEP = 15;

export interface NumberLabels {
  less: (step: number) => string;
  more: (step: number) => string;
  erase: string;
  done: string;
  /** The decimal sign of the language. */
  decimalSign: string;
  /** Names what a number may be. */
  range: (min: number, max: number) => string;
}

interface NumberDialogProps {
  labels: NumberLabels;
  title: string;
  value: number | null;
  /** Label of the button that removes the value, e.g. "Default" or "Off". */
  clearLabel?: string;
  onClose: () => void;
  onSubmit: (value: number | null) => void;
}

/** The app's own pad for durations. It fills from the right: 130 is 1:30. */
export function NumberDialog({ title, value, clearLabel, onClose, onSubmit, labels }: NumberDialogProps) {
  const [draft, setDraft] = useState("");
  const shown = parseClock(draft) ?? value;
  const submit = (next: number | null) => {
    onSubmit(next);
    onClose();
  };
  const press = (key: string) => {
    setDraft((current) => (key === ERASE ? current.slice(0, -1) : (current + key).slice(0, 5)));
  };
  return (
    <Prompt title={title} onClose={onClose}>
      <div className="numberDialog">
        <button
          type="button"
          className="chip"
          aria-label={labels.less(DURATION_STEP)}
          onClick={() => setDraft(toDigits(Math.max(0, (shown ?? 0) - DURATION_STEP)))}
        >
          −{DURATION_STEP}
        </button>
        <output className="numberDialog__value">{formatClock(shown ?? 0)}</output>
        <button
          type="button"
          className="chip"
          aria-label={labels.more(DURATION_STEP)}
          onClick={() => setDraft(toDigits((shown ?? 0) + DURATION_STEP))}
        >
          +{DURATION_STEP}
        </button>
      </div>
      <div className="chips chips--center">
        {QUICK_DURATIONS.map((seconds) => (
          <button key={seconds} type="button" className="chip" onClick={() => submit(seconds)}>
            {formatClock(seconds)}
          </button>
        ))}
      </div>
      <div className="keypad keypad--plain">
        <KeyGrid eraseLabel={labels.erase} onKey={press} />
      </div>
      <div className={clearLabel ? "prompt__pair" : "prompt__actions"}>
        {clearLabel && (
          <button type="button" className="button" onClick={() => submit(null)}>
            {clearLabel}
          </button>
        )}
        <button type="button" className="button button--primary" onClick={() => submit(shown)}>
          {labels.done}
        </button>
      </div>
    </Prompt>
  );
}

/** Seconds as the digits that would be typed for them. */
const toDigits = (seconds: number): string => formatClock(seconds).replaceAll(":", "");

type NumberFieldProps = { labels: NumberLabels } & (
  | (Omit<NumberDialogProps, "onClose" | "title" | "onSubmit" | "labels"> & {
      kind: "duration";
      label: string;
      /** Text shown while no value is set. */
      unset?: string;
      onChange: (value: number | null) => void;
      stacked?: boolean;
      live?: boolean;
    })
  | Omit<NumberInputProps, "decimalSign" | "rangeText">
);

/** One number of a list or form: typed on the phone's number pad, a duration on the app's own. */
export function NumberField({ labels, ...field }: NumberFieldProps) {
  return field.kind === "duration" ? (
    <DurationField {...field} labels={labels} />
  ) : (
    <NumberInput {...field} decimalSign={labels.decimalSign} rangeText={labels.range} />
  );
}

type DurationFieldProps = Extract<NumberFieldProps, { kind: "duration" }>;

function DurationField({ label, unset, onChange, stacked, value, clearLabel, labels }: DurationFieldProps) {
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
        <NumberDialog
          title={label}
          value={value}
          clearLabel={clearLabel}
          labels={labels}
          onClose={() => setOpen(false)}
          onSubmit={onChange}
        />
      )}
    </>
  );
}
