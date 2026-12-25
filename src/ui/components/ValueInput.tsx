import { useState } from "react";

interface ValueInputProps {
  label: string;
  /** Formatted stored value, "" when unset. */
  value: string;
  placeholder: string;
  inputMode: "decimal" | "numeric";
  onCommit: (text: string) => void;
}

/** Keeps what the user types while focused, so "82," is not rewritten mid-entry. */
export function ValueInput({ label, value, placeholder, inputMode, onCommit }: ValueInputProps) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <input
      className="valueInput"
      aria-label={label}
      inputMode={inputMode}
      autoComplete="off"
      enterKeyHint="done"
      value={draft ?? value}
      placeholder={placeholder}
      onFocus={(event) => {
        setDraft(value);
        const input = event.currentTarget;
        requestAnimationFrame(() => input.select());
      }}
      onChange={(event) => {
        setDraft(event.target.value);
        onCommit(event.target.value);
      }}
      onBlur={() => setDraft(null)}
      onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
    />
  );
}
