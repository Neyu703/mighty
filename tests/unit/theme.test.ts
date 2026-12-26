import { describe, expect, it } from "vitest";
import { mergeData } from "../../src/core/backup";
import { DEFAULT_SETTINGS, upgradeSettings } from "../../src/core/settings";
import {
  contrast,
  inkOn,
  isDark,
  makeReadable,
  PRESETS,
  resolveTheme,
  themeVariables,
  unreadable,
} from "../../src/core/theme";
import { readThemeFile, writeThemeFile } from "../../src/core/themeFile";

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

  it("keeps the faint colours of a light theme readable and leaves a dark one as it was", () => {
    // The colour a share of the text colour has when it lies on the ground
    const seen = (variable: string, text: string, ground: string) => {
      const share = Number(/ (\d+)%/.exec(variable)![1]) / 100;
      const channel = (hex: string, at: number) => Number.parseInt(hex.slice(at, at + 2), 16);
      const mixed = [1, 3, 5].map((at) => Math.round(channel(text, at) * share + channel(ground, at) * (1 - share)));
      return contrast(`#${mixed.map((value) => value.toString(16).padStart(2, "0")).join("")}`, ground);
    };
    const light = themeVariables(paper!);
    const { text, background, surface, field } = paper!.colours;
    for (const ground of [background, surface, field]) {
      expect(seen(light["--label-tertiary"]!, text, ground)).toBeGreaterThanOrEqual(3);
      expect(seen(light["--switch-off"]!, text, ground)).toBeGreaterThanOrEqual(3);
      expect(seen(light["--placeholder"]!, text, ground)).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast(light["--switch-on"]!, surface)).toBeGreaterThanOrEqual(3);
    const dark = themeVariables(slate!);
    expect([dark["--label-tertiary"], dark["--placeholder"], dark["--switch-off"], dark["--switch-on"]]).toEqual([
      "color-mix(in srgb, #f5f7fa 46%, transparent)",
      "color-mix(in srgb, #f5f7fa 46%, transparent)",
      "color-mix(in srgb, #f5f7fa 20%, transparent)",
      "#34c759",
    ]);
  });

  it("is shared as a file with the whole look", () => {
    const changed = {
      ...DEFAULT_SETTINGS,
      textSize: "huge",
      density: "roomy",
      corners: "round",
      buttons: "pill",
      typeface: "mono",
      motion: "off",
    } as const;
    const look = {
      textSize: "huge",
      density: "roomy",
      corners: "round",
      buttons: "pill",
      typeface: "mono",
      motion: "off",
    };
    expect(readThemeFile(writeThemeFile(slate!, changed), "x")).toEqual({ theme: { ...slate, id: "x" }, look });
  });

  it("reads older and damaged theme files", () => {
    const file = { app: "mighty-theme", name: "a", colours: slate!.colours };
    expect(readThemeFile(JSON.stringify(file), "x")?.look).toEqual({});
    const damaged = readThemeFile(JSON.stringify({ ...file, look: { corners: "star", motion: "calm" } }), "x");
    expect(damaged?.look).toMatchObject({ corners: "soft", motion: "calm", textSize: "normal" });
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
    const data = {
      settings: DEFAULT_SETTINGS,
      workouts: [],
      templates: [],
      customExercises: [],
      body: [],
      programmes: [],
    };
    const current = { ...data, settings: { ...DEFAULT_SETTINGS, customThemes: [{ ...slate!, id: "a" }] } };
    const older = { ...data, settings: { unit: "lb" } as typeof DEFAULT_SETTINGS };
    expect(mergeData(current, older).settings.customThemes).toHaveLength(1);
    const newer = { ...data, settings: { ...DEFAULT_SETTINGS, customThemes: [{ ...slate!, id: "b" }] } };
    expect(mergeData(current, newer).settings.customThemes).toHaveLength(2);
  });
});
