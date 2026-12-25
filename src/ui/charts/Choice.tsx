/** Single choice out of a few, as equal-width segments or as wrapping chips. */
export function Choice<Value extends string>({
  label,
  options,
  value,
  onPick,
  look = "chips",
}: {
  label: string;
  options: readonly (readonly [Value, string])[];
  value: Value;
  onPick: (value: Value) => void;
  look?: "chips" | "segments";
}) {
  return (
    <div className={look === "segments" ? "segmented segmented--fill" : "chips"} role="radiogroup" aria-label={label}>
      {options.map(([key, text]) => (
        <button
          key={key}
          type="button"
          role="radio"
          aria-checked={key === value}
          className={look === "segments" ? undefined : "chip"}
          onClick={() => onPick(key)}
        >
          {text}
        </button>
      ))}
    </div>
  );
}
