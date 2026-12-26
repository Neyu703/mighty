import type { ReactNode } from "react";
import { Icon } from "./Icon";

export const ERASE = "erase";

interface KeyGridProps {
  /** Offers a decimal key with the sign of the language; it always types "," for the values to parse. */
  decimal?: { sign: string; name: string } | undefined;
  eraseLabel: string;
  onKey: (key: string) => void;
  /** Takes the place of the decimal key when there is none. */
  extra?: ReactNode;
}

/** Digits, decimal sign and erase, as cells of the surrounding grid. */
export function KeyGrid({ decimal, eraseLabel, onKey, extra }: KeyGridProps) {
  const key = (value: string, label = value, name?: string) => (
    <button key={value} type="button" className="keypad__key" aria-label={name} onClick={() => onKey(value)}>
      {label}
    </button>
  );
  return (
    <>
      {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((digit) => key(digit))}
      {decimal ? key(",", decimal.sign, decimal.name) : (extra ?? <span />)}
      {key("0")}
      <button
        type="button"
        className="keypad__key"
        aria-label={eraseLabel}
        title={eraseLabel}
        onClick={() => onKey(ERASE)}
      >
        <Icon name="erase" />
      </button>
    </>
  );
}
