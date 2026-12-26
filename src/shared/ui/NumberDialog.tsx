import { useState } from "react";
import { formatClock, parseClock, parseDecimal } from "../number";
import { ERASE, KeyGrid } from "./KeyGrid";
import { Prompt } from "./Prompt";

const QUICK_DURATIONS = [60, 90, 120, 180];
const DURATION_STEP = 15;

export interface NumberLabels {
  less: (step: number) => string;
  more: (step: number) => string;
  erase: string;
  done: string;
  /** The decimal sign of the language and its spoken name. */
  decimal: { sign: string; name: string };
}

interface NumberDialogProps {
  labels: NumberLabels;
  title: string;
  kind: "duration" | "decimal" | "integer";
  value: number | null;
  /** Label of the button that removes the value, e.g. "Default" or "Off". */
  clearLabel?: string;
  onClose: () => void;
  onSubmit: (value: number | null) => void;
}

/** The app's own pad for single values. Durations fill from the right: 130 is 1:30. */
export function NumberDialog({ title, kind, value, clearLabel, onClose, onSubmit, labels }: NumberDialogProps) {
  const [draft, setDraft] = useState("");
  const duration = kind === "duration";
  const typed = duration ? parseClock(draft) : parseDecimal(draft);
  const shown = typed ?? value;
  const text = duration ? formatClock(shown ?? 0) : (draft || String(value ?? 0)).replace(/[.,]/, labels.decimal.sign);
  const submit = (next: number | null) => {
    onSubmit(next);
    onClose();
  };
  const press = (key: string) => {
    if (key === "," && draft.includes(",")) {
      return;
    }
    setDraft((current) => (key === ERASE ? current.slice(0, -1) : (current + key).slice(0, 5)));
  };
  return (
    <Prompt title={title} onClose={onClose}>
      <div className="numberDialog">
        {duration && (
          <button
            type="button"
            className="chip"
            aria-label={labels.less(DURATION_STEP)}
            onClick={() => setDraft(toDigits(Math.max(0, (shown ?? 0) - DURATION_STEP)))}
          >
            −{DURATION_STEP}
          </button>
        )}
        <output className="numberDialog__value">{text}</output>
        {duration && (
          <button
            type="button"
            className="chip"
            aria-label={labels.more(DURATION_STEP)}
            onClick={() => setDraft(toDigits((shown ?? 0) + DURATION_STEP))}
          >
            +{DURATION_STEP}
          </button>
        )}
      </div>
      {duration && (
        <div className="chips chips--center">
          {QUICK_DURATIONS.map((seconds) => (
            <button key={seconds} type="button" className="chip" onClick={() => submit(seconds)}>
              {formatClock(seconds)}
            </button>
          ))}
        </div>
      )}
      <div className="keypad keypad--plain">
        <KeyGrid decimal={kind === "decimal" ? labels.decimal : undefined} eraseLabel={labels.erase} onKey={press} />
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

interface NumberFieldProps extends Omit<NumberDialogProps, "onClose" | "title" | "onSubmit"> {
  label: string;
  /** Text shown while no value is set. */
  unset?: string;
  onChange: (value: number | null) => void;
  stacked?: boolean;
}

export function NumberField({ label, unset, onChange, stacked, ...dialog }: NumberFieldProps) {
  const [open, setOpen] = useState(false);
  const { value, kind } = dialog;
  const written = () =>
    kind === "duration" ? formatClock(value!) : String(value).replace(".", dialog.labels.decimal.sign);
  const text = value === null ? (unset ?? "–") : written();
  return (
    <>
      <div className={stacked ? "field" : "row row--static"}>
        <span className={stacked ? "" : "row__text"}>{label}</span>
        <button type="button" className="pickerButton" aria-label={`${label}: ${text}`} onClick={() => setOpen(true)}>
          {text}
        </button>
      </div>
      {open && <NumberDialog {...dialog} title={label} onClose={() => setOpen(false)} onSubmit={onChange} />}
    </>
  );
}
