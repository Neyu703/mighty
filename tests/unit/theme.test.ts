import { describe, expect, it } from "vitest";
import { mergeData } from "../../src/core/backup";
import { suggest } from "../../src/core/progression";
import { DEFAULT_SETTINGS, upgradeSettings } from "../../src/core/settings";
import {
  contrast,
  inkOn,
  isDark,
  makeReadable,
  PRESETS,
  readThemeFile,
  resolveTheme,
  themeVariables,
  unreadable,
  writeThemeFile,
} from "../../src/core/theme";
import { SETTINGS_LIST } from "../../src/data/settingsList";
import { bench, set } from "./data";

const [slate, , paper] = PRESETS;

describe("themes", () => {
  it("ships only readable presets", () => {
    for (const theme of PRESETS) {
      expect([theme.name, unreadable(theme.colours)]).toEqual([theme.name, []]);
    }
  });

  it("resolves own, preset, system and unknown ids", () => {
    const own = { ...slate!, id: "mine" };
    expect(resolveTheme("mine", [own], true)).toBe(own);
    expect(resolveTheme("system", [], true).id).toBe("slate");
    expect(resolveTheme("system", [], false).id).toBe("paper");
    expect(resolveTheme("gone", [], true).id).toBe("slate");
  });

  it("judges and repairs contrast", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21);
    expect([inkOn("#ffffff"), inkOn("#000000")]).toEqual(["#000000", "#ffffff"]);
    const bad = { ...slate!.colours, text: "#333333", accent: "#22272d" };
    expect(unreadable(bad)).toEqual(["text", "accent"]);
    expect(unreadable(makeReadable(bad))).toEqual([]);
  });

  it("turns into CSS variables", () => {
    expect([isDark(slate!), isDark(paper!)]).toEqual([true, false]);
    expect(themeVariables(slate!)["--bg"]).toBe("#22272d");
    expect(themeVariables(paper!)["--red"]).not.toBe(themeVariables(slate!)["--red"]);
  });

  it("is shared as a file", () => {
    expect(readThemeFile(writeThemeFile(slate!), "x")).toEqual({ ...slate, id: "x" });
    for (const text of ["x", "null", "{}", '{"app":"mighty-theme","name":"a","colours":{"text":"red"}}']) {
      expect(readThemeFile(text, "x")).toBeNull();
    }
  });
});

describe("settings", () => {
  it("upgrades settings stored by the first version", () => {
    expect(upgradeSettings({ theme: "light" }).themeId).toBe("paper");
    expect(upgradeSettings({ theme: "auto" }).themeId).toBe("system");
    expect(upgradeSettings({ theme: "?" }).themeId).toBe("slate");
    expect(upgradeSettings({ unit: "lb" })).toEqual({ ...DEFAULT_SETTINGS, unit: "lb" });
    expect(upgradeSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it("keeps own themes of both sides when a backup is restored", () => {
    const data = { settings: DEFAULT_SETTINGS, workouts: [], templates: [], customExercises: [] };
    const current = { ...data, settings: { ...DEFAULT_SETTINGS, customThemes: [{ ...slate!, id: "a" }] } };
    const older = { ...data, settings: { unit: "lb" } as typeof DEFAULT_SETTINGS };
    expect(mergeData(current, older).settings.customThemes).toHaveLength(1);
    const newer = { ...data, settings: { ...DEFAULT_SETTINGS, customThemes: [{ ...slate!, id: "b" }] } };
    expect(mergeData(current, newer).settings.customThemes).toHaveLength(2);
  });

  it("lists every option once and only existing settings", () => {
    const ids = SETTINGS_LIST.map((entry) => JSON.stringify(entry));
    expect(new Set(ids).size).toBe(ids.length);
    expect(SETTINGS_LIST.every((entry) => entry.key in DEFAULT_SETTINGS)).toBe(true);
  });

  it("feeds own steps and range into the suggestion", () => {
    const last = [set({ weight: 80, reps: 6 })];
    expect(suggest(bench, last, "kg", 0, { range: [4, 6], steps: { barbell: 1.25 } })).toMatchObject({
      weight: 81.25,
      reps: 4,
    });
  });
});
