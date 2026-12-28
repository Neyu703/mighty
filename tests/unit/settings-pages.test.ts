import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, SETTING_SECTIONS } from "../../src/core/settings";
import { entriesOf, fieldsOf, searchSettings, shownValue } from "../../src/core/settingsPages";
import { PAGES } from "../../src/settings/pages";

const ids = (query: string, language: "en" | "de" = "en") => searchSettings(query, language).map(({ page }) => page.id);

describe("settings pages", () => {
  it("place every setting that has a row on exactly one page", () => {
    const withRows = SETTING_SECTIONS.flatMap((section) => Object.entries(section.fields))
      .filter(([, field]) => field.rows.length > 0)
      .map(([name]) => name);
    expect(PAGES.flatMap(fieldsOf).sort()).toEqual(withRows.sort());
    expect(new Set(PAGES.map((page) => page.id)).size).toBe(PAGES.length);
  });

  it("show what is chosen", () => {
    const settings = DEFAULT_SETTINGS as unknown as Record<string, unknown>;
    expect(shownValue("unit", settings)).toEqual({ en: "kg", de: "kg" });
    expect(shownValue("restSeconds", settings)).toBe(120);
    expect(shownValue("appleHealth", settings)).toBe(false);
    expect(entriesOf(["repMin", "repMax"]).map(({ name }) => name)).toEqual(["repMin", "repMax"]);
  });

  it("are searched by page, group and row", () => {
    expect(ids("apple")).toEqual(["health"]);
    expect(searchSettings("apple", "en")[0]!.entries.map(({ name }) => name)).toEqual(["appleHealth"]);
    expect(ids("kurzbefehl", "de")).toEqual(["health"]);
    expect(searchSettings("corners", "en")[0]!.entries.map(({ name }) => name)).toEqual(["corners"]);
    // A group title finds all of its rows, a page without rows is still found by its words
    expect(searchSettings("fine tuning", "en")[0]!.entries).toHaveLength(3);
    expect(ids("hevy")).toEqual(["data"]);
    expect(ids("zzz")).toEqual([]);
    expect(ids("aple")).toContain("health");
    expect(ids("kurzbefhel", "de")).toEqual(["health"]);
  });
});
