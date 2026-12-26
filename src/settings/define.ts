/**
 * How a feature declares its settings: stored value, default, validation and the rows of the settings
 * page, all in one place. Knows nothing about workouts.
 */

import { inRange, type Range } from "../shared/number";

export interface Label {
  en: string;
  de: string;
}

/** The row as written while weights are shown in pounds: the stored values stay, the words change. */
export interface Choices {
  label: Label;
  options: { value: string; label: Label }[];
}

export type Control =
  | { kind: "toggle" }
  | ({ kind: "choice"; pounds?: Choices } & Omit<Choices, "label">)
  /** "unset" is shown while there is no value, "clear" names the button that removes it. */
  | {
      kind: "number";
      number: "duration" | "integer" | "decimal" | "height";
      unset?: Label;
      clear?: Label;
      range?: Range;
    };

/** What a control shows and hands back. */
export type Input = boolean | string | number | null;

export interface Row<Value = unknown> {
  id: string;
  label: Label;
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

const whole = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0;

export const hidden = <Value>(initial: Value, parse: Field<Value>["parse"]): Field<Value> => ({
  initial,
  parse,
  rows: [],
});

export const toggle = (label: Label, initial: boolean): Field<boolean> => ({
  initial,
  parse: (stored) => (typeof stored === "boolean" ? stored : undefined),
  rows: [{ id: "", label, control: { kind: "toggle" }, read: (value) => value, write: (_, on) => !!on }],
});

export function choice<Value extends string>(
  label: Label,
  initial: NoInfer<Value>,
  choices: Record<Value, Label>,
  pounds?: { label: Label; choices: Record<Value, Label> },
): Field<Value> {
  const listed = (named: Record<Value, Label>) => {
    const all = (Object.entries(named) as [Value, Label][]).map(([value, text]) => ({ value, label: text }));
    // An object lists whole numbers first, which would put "1" before "0.25"
    return all.every(({ value }) => Number.isFinite(Number(value)))
      ? all.sort((a, b) => Number(a.value) - Number(b.value))
      : all;
  };
  const entries = listed(choices);
  const parse = (stored: unknown) => entries.find((entry) => entry.value === stored)?.value;
  return {
    initial,
    parse,
    rows: [
      {
        id: "",
        label,
        control: {
          kind: "choice",
          options: entries,
          ...(pounds && { pounds: { label: pounds.label, options: listed(pounds.choices) } }),
        },
        read: (value) => value,
        write: (value, input) => parse(input) ?? value,
      },
    ],
  };
}

export const duration = (label: Label, initial: number): Field<number> => ({
  initial,
  parse: (stored) => (whole(stored) ? stored : undefined),
  rows: [
    {
      id: "",
      label,
      control: { kind: "number", number: "duration" },
      read: (value) => value,
      write: (_, input) => Number(input ?? 0),
    },
  ],
});

/**
 * A whole number where 0 means "decide for me".
 * @param range what can be entered; a stored value outside it stays until it is edited
 */
export const count = (label: Label, unset: Label, range?: Range): Field<number> => ({
  initial: 0,
  parse: (stored) => (whole(stored) ? stored : undefined),
  rows: [
    {
      id: "",
      label,
      control: { kind: "number", number: "integer", unset, clear: unset, range },
      read: (value) => value || null,
      write: (value, input) => {
        const next = Number(input ?? 0);
        return input === null || !range || inRange(next, range) ? next : value;
      },
    },
  ],
});

/** A height in whole centimetres, typed as centimetres or as feet and inches. */
export const height = (label: Label, unset: Label, range: Range): Field<number> => {
  const field = count(label, unset, range);
  return { ...field, rows: field.rows.map((row) => ({ ...row, control: { ...row.control, number: "height" } })) };
};

/** One optional number per key, e.g. an own rest per set type. A missing key means the default. */
export function numberPerKey<Key extends string>(
  keys: readonly Key[],
  row: {
    label: (key: Key) => Label;
    number: "duration" | "decimal";
    fallback: Label;
    /** What to show while there is no own value; nothing shows the fallback label. */
    shown?: (key: Key, all: Readonly<Record<string, unknown>>) => number;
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
export function exclude<Key extends string>(keys: readonly Key[], label: (key: Key) => Label): Field<Key[]> {
  return {
    initial: [],
    parse: (stored) => (Array.isArray(stored) ? keys.filter((key) => stored.includes(key)) : undefined),
    rows: keys.map((key) => ({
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
