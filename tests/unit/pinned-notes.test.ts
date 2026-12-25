import { describe, expect, it } from "vitest";
import { mergeData, readBackup, writeBackup } from "../../src/core/backup";
import { DEFAULT_SETTINGS, upgradeSettings, type Settings } from "../../src/core/settings";
import type { AppData } from "../../src/core/types";
import { PINNED_NOTE_LENGTH } from "../../src/settings/general";

const data = (pinnedNotes: Record<string, string>): AppData => ({
  settings: { ...DEFAULT_SETTINGS, pinnedNotes },
  workouts: [],
  templates: [],
  customExercises: [],
  body: [],
  programmes: [],
});

describe("pinned notes", () => {
  it("survive backup and restore, keeping those of both sides", () => {
    const restored = readBackup(writeBackup(data({ bench: "Pins 4", row: "Wide grip" }), 1));
    const merged = mergeData(data({ squat: "Hole 7", row: "Narrow" }), restored);
    expect(merged.settings.pinnedNotes).toEqual({ squat: "Hole 7", row: "Wide grip", bench: "Pins 4" });
  });

  it("stay when an older backup without them is imported", () => {
    const { pinnedNotes: _notes, ...old } = DEFAULT_SETTINGS;
    const merged = mergeData(data({ squat: "Hole 7" }), { ...data({}), settings: old as Settings });
    expect(merged.settings.pinnedNotes).toEqual({ squat: "Hole 7" });
  });

  it("drop unusable entries and cut long ones", () => {
    const stored = { a: "x".repeat(PINNED_NOTE_LENGTH + 1), b: "  ", c: 3 };
    const notes = upgradeSettings({ pinnedNotes: stored as unknown as Record<string, string> }).pinnedNotes;
    expect(notes).toEqual({ a: "x".repeat(PINNED_NOTE_LENGTH) });
    expect(upgradeSettings({ pinnedNotes: [] as unknown as Record<string, string> }).pinnedNotes).toEqual({});
  });
});
