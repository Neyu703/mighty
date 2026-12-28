/** Looks settings up for the settings page: by key, by what the overview shows and by search. */
import type { Field, Input, Label, Row } from "../settings/define";
import { PAGES, type Page } from "../settings/pages";
import { SETTING_SECTIONS } from "./settings";
import { searchLenient, textMatcher } from "../shared/search";
import type { Language } from "./types";

export interface Entry {
  /** Key of the setting the row belongs to. */
  name: string;
  row: Row;
}

const FIELDS = new Map<string, Field<unknown>>(SETTING_SECTIONS.flatMap((section) => Object.entries(section.fields)));

export const entriesOf = (names: readonly string[]): Entry[] =>
  names.flatMap((name) => FIELDS.get(name)!.rows.map((row) => ({ name, row })));

export const fieldsOf = (page: Page): string[] => page.groups.flatMap((group) => group.fields ?? []);

/** What the first row of a setting shows right now: an option, a number, or whether it is on. */
export function shownValue(name: string, settings: Readonly<Record<string, unknown>>): Label | Input {
  const row = FIELDS.get(name)!.rows[0]!;
  const value = row.read(settings[name], settings);
  return row.control.kind === "choice" ? row.control.options.find((option) => option.value === value)!.label : value;
}

export interface Found {
  page: Page;
  entries: Entry[];
}

/** A page is found by its own words with all its rows, otherwise by the rows and groups that match. */
export function searchSettings(query: string, language: Language): Found[] {
  return searchLenient((typos) => {
    const contains = textMatcher(query, typos);
    const matches = (label?: Label) => label !== undefined && contains(label[language]);
    return PAGES.flatMap((page) => {
      const whole = matches(page.title) || matches(page.keywords);
      const entries = page.groups.flatMap((group) =>
        entriesOf(group.fields ?? []).filter(({ row }) => whole || matches(group.title) || matches(row.label)),
      );
      return whole || entries.length > 0 ? [{ page, entries }] : [];
    });
  });
}
