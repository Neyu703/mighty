import { useEffect, useId, useRef, useState } from "react";
import { cleanNumber, fromFeet, inRange, inchesWithin, toFeet, type Range } from "../number";
import { Icon } from "./Icon";

export interface HeightInputProps {
  label: string;
  /** Centimetres. */
  value: number | null;
  clearLabel?: string;
  /** Centimetres. */
  range: Range;
  feetLabel: string;
  inchesLabel: string;
  rangeText: (min: string, max: string) => string;
  onChange: (value: number | null) => void;
}

type Parts = [feet: string, inches: string];

const inFeet = (inches: number): string => `${Math.floor(inches / 12)} ft ${inches % 12} in`;

/**
 * A height typed as feet and inches, handed on in centimetres. It counts when both fields are left,
 * so that typing the feet alone is not judged before the inches follow.
 */
export function HeightInput(props: HeightInputProps) {
  const { label, value, clearLabel, range, feetLabel, inchesLabel, rangeText, onChange } = props;
  const id = useId();
  const [draft, setDraft] = useState<Parts | null>(null);
  const [rejected, setRejected] = useState(false);
  /** Writes what was typed and not yet handed on. */
  const pending = useRef<(() => void) | null>(null);
  // A sheet may close under a focused field without a blur
  useEffect(() => () => pending.current?.(), []);

  const shown: Parts = value === null ? ["", ""] : (toFeet(value).map(String) as Parts);
  const parts = draft ?? shown;

  /** @returns false for a height outside the range, which is not handed on */
  const commit = ([feet, inches]: Parts): boolean => {
    if (feet === "" && inches === "") {
      if (value !== null && clearLabel !== undefined) {
        onChange(null);
      }
      return true;
    }
    const cm = fromFeet(Number(feet), Number(inches));
    if (!inRange(cm, range)) {
      return false;
    }
    // The same inches as before keep the stored centimetres as they are
    if (value === null || cm !== fromFeet(...toFeet(value))) {
      onChange(cm);
    }
    return true;
  };
  const revert = () => {
    pending.current = null;
    setRejected(false);
    setDraft(null);
  };
  const leave = () => {
    pending.current = null;
    if (draft && !commit(draft)) {
      setRejected(true);
    } else {
      setDraft(null);
    }
  };
  const field = (index: 0 | 1, name: string, unit: string) => (
    <>
      <input
        className="numberInput__field numberInput__field--part"
        type="text"
        inputMode="numeric"
        enterKeyHint="done"
        autoComplete="off"
        placeholder="–"
        aria-label={`${label}, ${name}`}
        aria-invalid={rejected || undefined}
        aria-describedby={rejected ? `${id}-range` : undefined}
        value={parts[index]}
        onFocus={(event) => event.target.select()}
        onChange={(event) => {
          const next: Parts = [...parts];
          next[index] = cleanNumber(event.target.value, false).slice(0, 2);
          setDraft(next);
          setRejected(false);
          pending.current = () => void commit(next);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            event.currentTarget.blur();
          } else if (event.key === "Escape" && (pending.current || rejected)) {
            event.preventDefault();
            revert();
          }
        }}
      />
      <span className="numberInput__unit" aria-hidden="true">
        {unit}
      </span>
    </>
  );
  const [min, max] = inchesWithin(range);

  return (
    <div className="row row--static">
      <span className="row__text">{label}</span>
      <div
        className="numberInput"
        role="group"
        aria-label={label}
        onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && leave()}
      >
        {clearLabel !== undefined && value !== null && (
          <button
            type="button"
            className="iconButton"
            aria-label={`${label}: ${clearLabel}`}
            onClick={() => {
              revert();
              onChange(null);
            }}
          >
            <Icon name="close" />
          </button>
        )}
        {field(0, feetLabel, "ft")}
        {field(1, inchesLabel, "in")}
      </div>
      {rejected && (
        <p id={`${id}-range`} className="numberInput__error" role="alert">
          {rangeText(inFeet(min), inFeet(max))}
        </p>
      )}
    </div>
  );
}
