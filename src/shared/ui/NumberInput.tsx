import { useEffect, useId, useRef, useState } from "react";
import { cleanNumber, parseDecimal } from "../number";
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
  onChange: (value: number | null) => void;
}

/**
 * A single value typed on the phone's own number pad. It counts when the field is left or Enter is
 * pressed; Escape takes it back.
 */
export function NumberInput(props: NumberInputProps) {
  const { label, kind, value, unset, clearLabel, live, stacked, decimalSign, onChange } = props;
  const id = useId();
  /** What is being typed; null shows the value. */
  const [draft, setDraft] = useState<string | null>(null);
  /** Writes what was typed and not yet handed on. */
  const pending = useRef<(() => void) | null>(null);
  // A sheet may close under a focused field without a blur
  useEffect(() => () => pending.current?.(), []);

  const commit = (text: string) => {
    const next = parseDecimal(text);
    // An empty field removes the value only where there is such a thing as no value
    if (next !== null ? next !== value : text === "" && value !== null && (clearLabel !== undefined || live)) {
      onChange(next);
    }
  };
  const flush = () => {
    pending.current?.();
    pending.current = null;
    setDraft(null);
  };
  const clear = () => {
    pending.current = null;
    setDraft(null);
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
          onFocus={(event) => event.target.select()}
          onChange={(event) => {
            const text = cleanNumber(event.target.value, kind === "decimal").slice(0, MAX_LENGTH);
            setDraft(text);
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
            } else if (event.key === "Escape" && pending.current) {
              // Only the typing is taken back; the next Escape closes what is around the field
              event.preventDefault();
              pending.current = null;
              setDraft(null);
            }
          }}
        />
        {clearLabel !== undefined && value !== null && (
          <button type="button" className="iconButton" aria-label={`${label}: ${clearLabel}`} onClick={clear}>
            <Icon name="close" />
          </button>
        )}
      </div>
    </div>
  );
}
