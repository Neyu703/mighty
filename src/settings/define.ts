/**
 * How a feature declares its settings: stored value, default, validation and the rows of the settings
 * page, all in one place. Knows nothing about workouts.
 */

export interface Label {
  en: string;
  de: string;
}

export type Control =
  | { kind: "toggle" }
  | { kind: "choice"; options: { value: string; label: Label }[] }
  /** "unset" is shown while there is no value, "clear" names the button that removes it. */
  | { kind: "number"; number: "duration" | "integer" | "decimal"; unset?: Label; clear?: Label };

/** What a control shows and hands back. */
export type Input = boolean | string | number | null;

export interface Row<Value = unknown> {
  id: string;
  label: Label;
  advanced?: boolean;
  control: Control;
  /** @param all every setting, for rows whose shown value depends on another one */
  read(value: Value, all: Readonly<Record<string, unknown>>): Input;
  write(value: Value, input: Input): Value;
}

export interface Field<Value> {
  initial: Value;
  /** @returns the stored value if it is usable, undefined to fall back */
  parse(stored: unknown): Value | undefined;
  /** Empty for values that have their own screen or are not chosen by hand. */
  rows: Row<Value>[];
}

export interface Section<Fields = Record<string, Field<never>>> {
  id: string;
  title: Label;
  fields: Fields;
}

export const defineSection = <Fields>(id: string, title: Label, fields: Fields): Section<Fields> => ({
  id,
  title,
  fields,
});

interface RowOptions {
  advanced?: boolean;
}

const whole = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0;

export const hidden = <Value>(initial: Value, parse: Field<Value>["parse"]): Field<Value> => ({
  initial,
  parse,
  rows: [],
});

export const toggle = (label: Label, initial: boolean, options: RowOptions = {}): Field<boolean> => ({
  initial,
  parse: (stored) => (typeof stored === "boolean" ? stored : undefined),
  rows: [{ ...options, id: "", label, control: { kind: "toggle" }, read: (value) => value, write: (_, on) => !!on }],
});

export function choice<Value extends string>(
  label: Label,
  initial: NoInfer<Value>,
  choices: Record<Value, Label>,
  options: RowOptions = {},
): Field<Value> {
  const entries = (Object.entries(choices) as [Value, Label][]).map(([value, text]) => ({ value, label: text }));
  const parse = (stored: unknown) => entries.find((entry) => entry.value === stored)?.value;
  return {
    initial,
    parse,
    rows: [
      {
        ...options,
        id: "",
        label,
        control: { kind: "choice", options: entries },
        read: (value) => value,
        write: (value, input) => parse(input) ?? value,
      },
    ],
  };
}

export const duration = (label: Label, initial: number, options: RowOptions = {}): Field<number> => ({
  initial,
  parse: (stored) => (whole(stored) ? stored : undefined),
  rows: [
    {
      ...options,
      id: "",
      label,
      control: { kind: "number", number: "duration" },
      read: (value) => value,
      write: (_, input) => Number(input ?? 0),
    },
  ],
});

/** A whole number where 0 means "decide for me". */
export const count = (label: Label, unset: Label, options: RowOptions = {}): Field<number> => ({
  initial: 0,
  parse: (stored) => (whole(stored) ? stored : undefined),
  rows: [
    {
      ...options,
      id: "",
      label,
      control: { kind: "number", number: "integer", unset, clear: unset },
      read: (value) => value || null,
      write: (_, input) => Number(input ?? 0),
    },
  ],
});

/** One optional number per key, e.g. an own rest per set type. A missing key means the default. */
export function numberPerKey<Key extends string>(
  keys: readonly Key[],
  row: {
    label: (key: Key) => Label;
    number: "duration" | "decimal";
    fallback: Label;
    /** What to show while there is no own value; nothing shows the fallback label. */
    shown?: (key: Key, all: Readonly<Record<string, unknown>>) => number;
    advanced?: boolean;
  },
): Field<Partial<Record<Key, number>>> {
  type Value = Partial<Record<Key, number>>;
  const without = (value: Value, key: Key): Value => {
    const { [key]: _removed, ...others } = value;
    return others as Value;
  };
  return {
    initial: {},
    parse: (stored) =>
      typeof stored === "object" && stored !== null
        ? (Object.fromEntries(
            Object.entries(stored).filter(
              ([key, value]) => keys.includes(key as Key) && typeof value === "number" && value >= 0,
            ),
          ) as Value)
        : undefined,
    rows: keys.map((key) => ({
      id: key,
      label: row.label(key),
      advanced: row.advanced,
      control: { kind: "number", number: row.number, unset: row.fallback, clear: row.fallback },
      read: (value, all) => value[key] ?? row.shown?.(key, all) ?? null,
      // A decimal of 0 is no step at all, a rest of 0 means "no rest"
      write: (value, input) =>
        input === null || (input === 0 && row.number === "decimal")
          ? without(value, key)
          : { ...value, [key]: Number(input) },
    })),
  };
}

/** A list of things that can each be switched off; stores what is off. */
export function exclude<Key extends string>(
  keys: readonly Key[],
  label: (key: Key) => Label,
  options: RowOptions = {},
): Field<Key[]> {
  return {
    initial: [],
    parse: (stored) => (Array.isArray(stored) ? keys.filter((key) => stored.includes(key)) : undefined),
    rows: keys.map((key) => ({
      ...options,
      id: key,
      label: label(key),
      control: { kind: "toggle" },
      read: (value) => !value.includes(key),
      write: (value, on) => (on ? value.filter((item) => item !== key) : [...value, key]),
    })),
  };
}

export const AUTO: Label = { en: "Automatic", de: "Automatisch" };
export const DEFAULT: Label = { en: "Default", de: "Standard" };
