import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, SETTING_SECTIONS, upgradeSettings, type Settings } from "../../src/core/settings";
import { PRESETS } from "../../src/core/theme";
import type { Input, Row } from "../../src/settings/define";

const rowsOf = (key: string): Row[] =>
  SETTING_SECTIONS.map((section) => section.fields[key]).find(Boolean)!.rows as Row[];

const write = (key: string, value: unknown, input: Input, row = 0) => rowsOf(key)[row]!.write(value, input);

const read = (key: string, value: unknown, all: Record<string, unknown> = {}, row = 0) =>
  rowsOf(key)[row]!.read(value, all);

describe("settings registry", () => {
  it("registers every key once and every default passes its own check", () => {
    const fields = SETTING_SECTIONS.flatMap((section) => Object.entries(section.fields));
    expect(new Set(fields.map(([key]) => key)).size).toBe(fields.length);
    for (const [key, field] of fields) {
      expect([key, field.parse(field.initial)]).toEqual([key, field.initial]);
    }
  });

  it("falls back for unusable stored values and keeps unknown keys", () => {
    const junk = {
      unit: "stone",
      sound: "yes",
      restSeconds: -1,
      repMin: 1.5,
      steps: "x",
      customThemes: "x",
      themeId: 3,
      lastBackupAt: "today",
      later: 1,
    } as unknown as Settings;
    expect(upgradeSettings(junk)).toEqual({ ...DEFAULT_SETTINGS, later: 1 });
    const base: Settings = { ...DEFAULT_SETTINGS, unit: "lb" };
    expect(upgradeSettings(junk, base).unit).toBe("lb");
  });

  it("drops broken entries of records and theme lists", () => {
    const stored = {
      restByType: { warmup: 30, drop: "x", other: 5 },
      customThemes: [{ ...PRESETS[0]!, id: "a" }, { id: "b" }, null],
    } as unknown as Settings;
    const result = upgradeSettings(stored);
    expect(result.restByType).toEqual({ warmup: 30 });
    expect(result.customThemes.map((theme) => theme.id)).toEqual(["a"]);
  });

  it("takes a profile number only inside its range, and leaves stored ones alone", () => {
    const year = new Date().getFullYear() - 5;
    for (const [key, min, max] of [
      ["birthYear", 1900, year],
      ["heightCm", 100, 250],
      ["restingHeartRate", 25, 150],
    ] as const) {
      expect([write(key, 0, min), write(key, 0, max)]).toEqual([min, max]);
      expect([write(key, min, min - 1), write(key, max, max + 1), write(key, min, 0)]).toEqual([min, max, min]);
      expect(write(key, min, null)).toBe(0);
    }
    const odd = { ...DEFAULT_SETTINGS, birthYear: 19, heightCm: 18, restingHeartRate: 999 };
    expect(upgradeSettings(odd)).toEqual(odd);
  });

  it("reads and writes each kind of row", () => {
    expect([read("sound", true), write("sound", true, false)]).toEqual([true, false]);
    expect([read("unit", "kg"), write("unit", "kg", "lb"), write("unit", "kg", "x")]).toEqual(["kg", "lb", "kg"]);
    expect([read("restSeconds", 90), write("restSeconds", 90, 60), write("restSeconds", 90, null)]).toEqual([
      90, 60, 0,
    ]);
    expect([read("repMin", 0), read("repMin", 5), write("repMin", 5, null), write("repMin", 0, 8)]).toEqual([
      null,
      5,
      0,
      8,
    ]);
  });

  it("keeps one optional number per key", () => {
    expect([read("restByType", {}), read("restByType", { warmup: 30 })]).toEqual([null, 30]);
    expect(write("restByType", {}, 0)).toEqual({ warmup: 0 });
    expect(write("restByType", { warmup: 30, drop: 10 }, null)).toEqual({ drop: 10 });
    expect([read("steps", {}), read("steps", {}, { unit: "lb" }), read("steps", { barbell: 1 })]).toEqual([2.5, 5, 1]);
    expect(write("steps", { barbell: 1 }, 0)).toEqual({});
    expect(write("steps", {}, 1.25)).toEqual({ barbell: 1.25 });
  });
});
