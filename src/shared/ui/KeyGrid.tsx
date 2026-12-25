import { Icon } from "./Icon";

export const ERASE = "erase";

interface KeyGridProps {
  /** Offers a decimal comma. */
  decimal: boolean;
  eraseLabel: string;
  onKey: (key: string) => void;
}

/** Digits, comma and erase, as cells of the surrounding grid. */
export function KeyGrid({ decimal, eraseLabel, onKey }: KeyGridProps) {
  const key = (label: string) => (
    <button key={label} type="button" className="keypad__key" onClick={() => onKey(label)}>
      {label}
    </button>
  );
  return (
    <>
      {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map(key)}
      {decimal ? key(",") : <span />}
      {key("0")}
      <button type="button" className="keypad__key" aria-label={eraseLabel} onClick={() => onKey(ERASE)}>
        <Icon name="erase" />
      </button>
    </>
  );
}
