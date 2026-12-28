import { describe, expect, it } from "vitest";
import { BackupError, mergeData, readBackup, writeBackup } from "../../src/core/backup";
import {
  bodyUnit,
  entriesOf,
  fromDateInput,
  isPlausible,
  movedWeight,
  shownValue,
  storedValue,
  valueAt,
} from "../../src/core/body";
import { dayKey } from "../../src/core/calendar";
import { fromFeet, inchesWithin, toFeet } from "../../src/shared/number";
import { seriesOf, weeksOf } from "../../src/core/insights";
import { DEFAULT_SETTINGS } from "../../src/core/settings";
import { sessionsOf, workoutVolume } from "../../src/core/stats";
import type { AppData, BodyEntry } from "../../src/core/types";
import { createAppStore } from "../../src/store";
import { selectBodyKgAt } from "../../src/store/selectors";
import { bodySlice, settingsSlice } from "../../src/store/slices";
import { entry, set, workout } from "./data";

const weighed = (id: string, time: number, value: number): BodyEntry => ({ id, kind: "weight", time, value });
const entries = [weighed("b", 200, 82), weighed("a", 100, 80)];

const data: AppData = {
  settings: DEFAULT_SETTINGS,
  workouts: [],
  templates: [],
  customExercises: [],
  body: [weighed("a", 100, 80)],
  programmes: [],
};

const pullUps = workout("w", 150, [
  entry("pull-up", [set({ weight: 10, reps: 5, done: true }), set({ weight: null, reps: 8, done: true })]),
  entry("dip-assisted", [set({ weight: 30, reps: 6, done: true })]),
]);
const measurementOf = (id: string) => (id === "pull-up" ? "weightedBodyweight" : "assisted");

describe("body values", () => {
  it("applies the latest value up to a moment", () => {
    const sorted = entriesOf(entries, "weight");
    expect(sorted.map((item) => item.id)).toEqual(["a", "b"]);
    expect([50, 100, 199, 500].map((time) => valueAt(sorted, time))).toEqual([80, 80, 80, 82]);
    expect(valueAt([], 1)).toBe(0);
  });

  it("adds the body to extra load and takes help away from it", () => {
    expect(movedWeight(10, "weightedBodyweight", 80)).toBe(90);
    expect(movedWeight(null, "weightedBodyweight", 80)).toBe(80);
    expect(movedWeight(30, "assisted", 80)).toBe(50);
    expect(movedWeight(100, "assisted", 80)).toBe(0);
    expect(movedWeight(60, "weightReps", 80)).toBe(60);
    expect(movedWeight(10, "weightedBodyweight", 0)).toBe(10);
  });

  it("counts into volume only when a body weight is given", () => {
    expect(workoutVolume(pullUps, measurementOf)).toBe(50);
    expect(workoutVolume(pullUps, measurementOf, 80)).toBe(90 * 5 + 80 * 8 + 50 * 6);
    expect(weeksOf([pullUps], measurementOf, 1, 150, () => 80)[0]!.volume).toBe(1390);
    const sessions = sessionsOf([pullUps], "pull-up");
    expect(seriesOf(sessions, "volume")[0]!.value).toBe(50);
    expect(seriesOf(sessions, "volume", (item) => movedWeight(item.weight, "weightedBodyweight", 80))[0]!.value).toBe(
      1090,
    );
  });

  it("follows the setting", () => {
    const store = createAppStore();
    store.dispatch(bodySlice.actions.saved(entries));
    expect(selectBodyKgAt(store.getState())(150)).toBe(0);
    store.dispatch(settingsSlice.actions.settingsChanged({ countBodyWeight: true }));
    expect(selectBodyKgAt(store.getState())(150)).toBe(80);
  });

  it("converts weights and lengths into the chosen units", () => {
    const metric = { unit: "lb", lengthUnit: "cm" } as const;
    const imperial = { unit: "lb", lengthUnit: "in" } as const;
    expect([bodyUnit("weight", metric), bodyUnit("waist", metric), bodyUnit("bodyFat", imperial)]).toEqual([
      "lb",
      "cm",
      "%",
    ]);
    expect(bodyUnit("waist", imperial)).toBe("in");
    expect(shownValue("weight", storedValue("weight", 180, metric), metric)).toBe(180);
    expect([storedValue("waist", 82, metric), shownValue("waist", 82, metric)]).toEqual([82, 82]);
    expect([storedValue("waist", 32.5, imperial), shownValue("waist", 82, imperial)]).toEqual([82.55, 32.3]);
    expect(shownValue("waist", storedValue("waist", 32.3, imperial), imperial)).toBe(32.3);
    expect(shownValue("bodyFat", storedValue("bodyFat", 15, imperial), imperial)).toBe(15);
  });

  it("turns a height into feet and inches and back without drifting", () => {
    expect([toFeet(180), toFeet(182.88), fromFeet(5, 11)]).toEqual([[5, 11], [6, 0], 180]);
    expect(inchesWithin([100, 250])).toEqual([40, 98]);
    for (let inches = 40; inches <= 98; inches += 1) {
      const [feet, rest] = toFeet(fromFeet(0, inches));
      expect(feet * 12 + rest).toBe(inches);
    }
  });

  it("refuses values that cannot be meant", () => {
    expect([null, 0, -1].some((value) => isPlausible("waist", value))).toBe(false);
    expect(isPlausible("waist", 120)).toBe(true);
    expect(isPlausible("bodyFat", 15)).toBe(true);
    expect(isPlausible("bodyFat", 120)).toBe(false);
  });

  it("keeps the measurements apart", () => {
    const waist: BodyEntry = { id: "w", kind: "waist", time: 150, value: 84 };
    expect(entriesOf([...entries, waist], "waist")).toEqual([waist]);
  });

  it("turns moments into date inputs and back", () => {
    const morning = new Date(2026, 0, 5, 7, 30).getTime();
    expect(dayKey(morning)).toBe("2026-01-05");
    expect(fromDateInput("2026-01-05", morning)).toBe(morning);
    expect(fromDateInput("2025-12-31", morning)).toBe(new Date(2025, 11, 31, 12).getTime());
    expect(fromDateInput("", morning)).toBeNull();
  });
});

describe("body values in backups", () => {
  it("survive backup and restore", () => {
    const restored = readBackup(writeBackup(data, 1));
    expect(restored.body).toEqual(data.body);
    expect(mergeData({ ...data, body: [weighed("c", 300, 81)] }, restored).body.map((item) => item.id)).toEqual([
      "c",
      "a",
    ]);
  });

  it("are empty in a backup from before them", () => {
    const { body: _body, ...old } = data;
    const text = JSON.stringify({ app: "gym-tracker", version: 1, exportedAt: 1, ...old });
    expect(readBackup(text).body).toEqual([]);
  });

  it("are rejected when broken", () => {
    const text = JSON.stringify({ app: "gym-tracker", version: 2, exportedAt: 1, ...data, body: [{ id: "x" }] });
    expect(() => readBackup(text)).toThrow(BackupError);
  });
});
