import { useState } from "react";
import { searchLenient, textMatcher } from "../search";
import { Icon } from "./Icon";
import { Prompt } from "./Prompt";
import { slidingPill } from "./slidingPill";

export interface Choice<Value extends string | number> {
  value: Value;
  label: string;
}

interface ChoiceFieldProps<Value extends string | number> {
  label: string;
  value: Value;
  options: Choice<Value>[];
  onChange: (value: Value) => void;
  searchLabel: string;
  /** Show the label above the control, for forms. */
  stacked?: boolean;
}

/** Two or three options switch in place; longer lists open as the app's own sheet instead of the system picker. */
export function ChoiceField<Value extends string | number>(props: ChoiceFieldProps<Value>) {
  const { label, value, options, onChange, stacked, searchLabel } = props;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const current = options.find((option) => option.value === value);
  const found = searchLenient((typos) => {
    const contains = textMatcher(query, typos);
    return options.filter((option) => contains(option.label));
  });

  const control =
    options.length <= 3 ? (
      <span className="segmented" role="radiogroup" aria-label={label} ref={slidingPill}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={option.value === value}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </span>
    ) : (
      <button
        type="button"
        className="pickerButton"
        aria-label={`${label}: ${current?.label ?? ""}`}
        onClick={() => setOpen(true)}
      >
        <span>{current?.label}</span>
        <Icon name="down" />
      </button>
    );

  return (
    <>
      <div className={stacked ? "field" : "row row--static"}>
        <span className={stacked ? "" : "row__text"}>{label}</span>
        {control}
      </div>
      {open && (
        <Prompt title={label} onClose={() => setOpen(false)}>
          {options.length > 12 && (
            <input
              type="search"
              className="textInput"
              aria-label={searchLabel}
              placeholder={searchLabel}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          )}
          <ul className="list list--scroll">
            {found.map((option) => (
              <li key={option.value}>
                <button
                  type="button"
                  className="row"
                  aria-pressed={option.value === value}
                  onClick={() => {
                    onChange(option.value);
                    setOpen(false);
                    setQuery("");
                  }}
                >
                  <span className="row__text">{option.label}</span>
                  {option.value === value && <Icon name="check" />}
                </button>
              </li>
            ))}
          </ul>
        </Prompt>
      )}
    </>
  );
}
