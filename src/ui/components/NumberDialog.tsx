import { useState } from "react";
import { formatClock, parseClock, parseDecimal } from "../../core/units";
import { useMessages } from "../../i18n";
import { Icon } from "./Icon";
import { Prompt } from "./Prompt";

const QUICK_DURATIONS = [60, 90, 120, 180];
const DURATION_STEP = 15;

interface NumberDialogProps {
  title: string;
  kind: "duration" | "decimal" | "integer";
  value: number | null;
  /** Label of the button that removes the value, e.g. "Default" or "Off". */
  clearLabel?: string;
  onClose: () => void;
  onSubmit: (value: number | null) => void;
}

/** The app's own pad for single values. Durations fill from the right: 130 is 1:30. */
export function NumberDialog({ title, kind, value, clearLabel, onClose, onSubmit }: NumberDialogProps) {
  const m = useMessages();
  const [draft, setDraft] = useState("");
  const duration = kind === "duration";
  const typed = duration ? parseClock(draft) : parseDecimal(draft);
  const shown = typed ?? value;
  const text = duration ? formatClock(shown ?? 0) : draft || String(value ?? 0);
  const submit = (next: number | null) => {
    onSubmit(next);
    onClose();
  };
  const press = (key: string) => {
    if (key === "," && draft.includes(",")) {
      return;
    }
    setDraft((current) => (key === "delete" ? current.slice(0, -1) : (current + key).slice(0, 5)));
  };
  const key = (label: string) => (
    <button key={label} type="button" className="keypad__key" onClick={() => press(label)}>
      {label}
    </button>
  );

  return (
    <Prompt title={title} onClose={onClose}>
      <div className="numberDialog">
        {duration && (
          <button
            type="button"
            className="chip"
            aria-label={m.keypad.less(DURATION_STEP)}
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
            aria-label={m.keypad.more(DURATION_STEP)}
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
        {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map(key)}
        {kind === "decimal" ? key(",") : <span />}
        {key("0")}
        <button type="button" className="keypad__key" aria-label={m.keypad.erase} onClick={() => press("delete")}>
          <Icon name="erase" />
        </button>
      </div>
      <div className={clearLabel ? "prompt__pair" : "prompt__actions"}>
        {clearLabel && (
          <button type="button" className="button" onClick={() => submit(null)}>
            {clearLabel}
          </button>
        )}
        <button type="button" className="button button--primary" onClick={() => submit(shown)}>
          {m.common.done}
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
  const text = value === null ? (unset ?? "–") : kind === "duration" ? formatClock(value) : String(value);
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
