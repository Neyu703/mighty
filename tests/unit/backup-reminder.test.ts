import { describe, expect, it } from "vitest";
import { backupDue } from "../../src/core/backup";
import { DEFAULT_SETTINGS, upgradeSettings, type Settings } from "../../src/core/settings";
import type { Workout } from "../../src/core/types";

const DAY = 86_400_000;
const now = 1000 * DAY;
const done = (daysAgo: number, ended = true): Workout => ({
  id: `w${daysAgo}`,
  name: "W",
  startedAt: now - daysAgo * DAY,
  endedAt: ended ? now - daysAgo * DAY : null,
  notes: "",
  exercises: [],
});
const settings = (changes: Partial<Settings>): Settings => ({
  ...DEFAULT_SETTINGS,
  backupWorkouts: 3,
  backupDays: 30,
  ...changes,
});

describe("backup reminder", () => {
  it("asks after enough workouts since the last backup", () => {
    const workouts = [done(1), done(2), done(3)];
    expect(backupDue(settings({}), workouts, now)).toBe(3);
    expect(backupDue(settings({ lastBackupAt: now - 2.5 * DAY }), workouts, now)).toBeNull();
  });

  it("asks after enough days, counted from the backup or else the first workout", () => {
    expect(backupDue(settings({}), [done(31, false)], now)).toBe(1);
    expect(backupDue(settings({}), [done(29)], now)).toBeNull();
    expect(backupDue(settings({ lastBackupAt: now - 40 * DAY }), [done(1)], now)).toBe(1);
  });

  it("stays quiet without new workouts, when postponed and when switched off", () => {
    expect(backupDue(settings({}), [], now)).toBeNull();
    expect(backupDue(settings({ lastBackupAt: now - 40 * DAY }), [done(50)], now)).toBeNull();
    expect(backupDue(settings({ backupPostponedAt: now }), [done(31)], now)).toBeNull();
    expect(backupDue(settings({ backupWorkouts: 0, backupDays: 0 }), [done(99), done(98), done(97)], now)).toBeNull();
  });

  it("has usable defaults", () => {
    expect([DEFAULT_SETTINGS.backupWorkouts, DEFAULT_SETTINGS.backupDays]).toEqual([10, 30]);
    expect(upgradeSettings({ backupPostponedAt: "x" as unknown as number }).backupPostponedAt).toBeNull();
  });
});
