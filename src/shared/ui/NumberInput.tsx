import { useEffect, useId, useRef, useState } from "react";
import { cleanNumber, inRange, parseDecimal, type Range } from "../number";
import { Icon } from "./Icon";

/** Characters a single value may have, the decimal sign included. */
const MAX_LENGTH = 5;

export interface NumberInputProps {
  label: string;
  kind: "decimal" | "integer";
  value: number | null;
  /** Text shown while no value is set. */
  unset?: string;
  /** Label of the button that removes the value, e.g. "Default" or "Off". */
  clearLabel?: string;
  /** Hands every keystroke on, for drafts where half a number does no harm. */
  live?: boolean;
  stacked?: boolean;
  /** The decimal sign of the language; both are accepted when typing. */
  decimalSign: string;
  /** What may be entered; anything else is not handed on, and the field names the range. */
  range?: Range;
  rangeText: (min: number, max: number) => string;
  onChange: (value: number | null) => void;
}

/**
 * A single value typed on the phone's own number pad. It counts when the field is left or Enter is
 * pressed; Escape takes it back. A value outside the range stays in the field, marked, until corrected.
 */
export function NumberInput(props: NumberInputProps) {
  const { label, kind, value, unset, clearLabel, live, stacked, decimalSign, range, rangeText, onChange } = props;
  const id = useId();
  /** What is being typed; null shows the value. */
  const [draft, setDraft] = useState<string | null>(null);
  /** Whether the field was left with a value outside the range. */
  const [rejected, setRejected] = useState(false);
  /** Writes what was typed and not yet handed on. */
  const pending = useRef<(() => void) | null>(null);
  // A sheet may close under a focused field without a blur
  useEffect(() => () => pending.current?.(), []);

  const outside = (text: string) => {
    const next = parseDecimal(text);
    return range !== undefined && next !== null && !inRange(next, range);
  };
  const commit = (text: string) => {
    if (outside(text)) {
      return;
    }
    const next = parseDecimal(text);
    // An empty field removes the value only where there is such a thing as no value
    if (next !== null ? next !== value : text === "" && value !== null && (clearLabel !== undefined || live)) {
      onChange(next);
    }
  };
  const flush = () => {
    pending.current?.();
    pending.current = null;
    if (draft !== null && outside(draft)) {
      setRejected(true);
    } else {
      setDraft(null);
    }
  };
  const revert = () => {
    pending.current = null;
    setRejected(false);
    setDraft(null);
  };
  const clear = () => {
    revert();
    onChange(null);
  };

  return (
    <div className={stacked ? "field" : "row row--static"}>
      <label htmlFor={id} className={stacked ? "" : "row__text"}>
        {label}
      </label>
      <div className="numberInput">
        <input
          id={id}
          className="numberInput__field"
          type="text"
          inputMode={kind === "integer" ? "numeric" : "decimal"}
          enterKeyHint="done"
          autoComplete="off"
          placeholder={unset ?? "–"}
          value={draft ?? (value === null ? "" : String(value).replace(".", decimalSign))}
          aria-invalid={rejected || undefined}
          aria-describedby={rejected ? `${id}-range` : undefined}
          onFocus={(event) => event.target.select()}
          onChange={(event) => {
            const text = cleanNumber(event.target.value, kind === "decimal").slice(0, MAX_LENGTH);
            setDraft(text);
            setRejected(false);
            if (live) {
              commit(text);
            } else {
              pending.current = () => commit(text);
            }
          }}
          onBlur={flush}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              event.currentTarget.blur();
            } else if (event.key === "Escape" && (pending.current || rejected)) {
              // Only the typing is taken back; the next Escape closes what is around the field
              event.preventDefault();
              revert();
            }
          }}
        />
        {clearLabel !== undefined && value !== null && (
          <button type="button" className="iconButton" aria-label={`${label}: ${clearLabel}`} onClick={clear}>
            <Icon name="close" />
          </button>
        )}
      </div>
      {rejected && range && (
        <p id={`${id}-range`} className="numberInput__error" role="alert">
          {rangeText(...range)}
        </p>
      )}
    </div>
  );
}
