import { describe, expect, it } from "vitest";
import { BACKUP_VERSION, mergeData, readBackup, writeBackup } from "../../src/core/backup";
import { muscleForModelMuscle } from "../../src/core/anatomy";
import { detectDelimiter, parseCsv } from "../../src/core/csv";
import { newId } from "../../src/core/ids";
import { guessMuscles } from "../../src/core/muscleGuess";
import { estimate1RM, previousSets, recordsOf, sessionsOf, workoutVolume } from "../../src/core/stats";
import type { AppData } from "../../src/core/types";
import { formatClock, fromKg, parseClock, parseDecimal, toKg } from "../../src/core/units";
import { cleanNumber } from "../../src/shared/number";
import {
  copyExercises,
  createSet,
  createWorkout,
  finishWorkout,
  isLoggable,
  restsAfter,
  toTemplate,
  toggleSuperset,
} from "../../src/core/workout";
import { CATALOGUE } from "../../src/data/catalogue";
import { MUSCLES } from "../../src/data/muscles";
import { DEFAULT_SETTINGS } from "../../src/core/settings";
import { bench, entry, set, workout } from "./data";

describe("catalogue", () => {
  it("has unique names and only known muscles", () => {
    expect(new Set(CATALOGUE.map((item) => item.name)).size).toBe(CATALOGUE.length);
    for (const item of CATALOGUE) {
      expect([...item.primary, ...item.secondary].every((muscle) => MUSCLES.includes(muscle))).toBe(true);
    }
  });
});

describe("csv", () => {
  it("handles quotes, both delimiters, a BOM and blank lines", () => {
    expect(detectDelimiter("a;b;c")).toBe(";");
    expect(parseCsv('﻿a,b\r\n"x,\n""y""",2\n\n3\r4,5')).toEqual([
      { a: 'x,\n"y"', b: "2" },
      { a: "3", b: "" },
      { a: "4", b: "5" },
    ]);
    expect(parseCsv("")).toEqual([]);
  });
});

describe("units", () => {
  it("keeps what may stand in a number field", () => {
    expect(["82,5", "82.5.1", "-8 kg", "1x,2,"].map((text) => cleanNumber(text, true))).toEqual([
      "82,5",
      "82.5",
      "8",
      "1,2",
    ]);
    expect(["12.5", "1a2", "70"].map((text) => cleanNumber(text, false))).toEqual(["12", "1", "70"]);
    expect(["102.25", "42,195", "1234.567"].map((text) => cleanNumber(text, true))).toEqual([
      "102.25",
      "42,195",
      "1234.5",
    ]);
  });
  it("converts and parses", () => {
    expect(fromKg(toKg(225, "lb"), "lb")).toBe(225);
    expect(fromKg(toKg(80, "kg"), "kg")).toBe(80);
    expect(parseDecimal(" 82,5 ")).toBe(82.5);
    expect([parseDecimal(""), parseDecimal("x"), parseDecimal("-1")]).toEqual([null, null, null]);
    expect([parseClock("90"), parseClock("130"), parseClock("1:30"), parseClock("1:02:03")]).toEqual([
      90, 90, 90, 3723,
    ]);
    expect([parseClock(""), parseClock("a"), parseClock("1:2:3:4")]).toEqual([null, null, null]);
    expect([formatClock(90), formatClock(3723), formatClock(-4)]).toEqual(["1:30", "1:02:03", "0:00"]);
    expect(newId()).toMatch(/^[0-9a-f]{16}$/);
  });
});

describe("muscles", () => {
  it("guesses from names and maps the model", () => {
    expect(guessMuscles("Odd Row Machine").primary).toEqual(["upperBack"]);
    expect(guessMuscles("Something")).toEqual({ primary: [], secondary: [] });
    expect(muscleForModelMuscle("Glutes", "gluteus_medius")).toBe("abductors");
    expect(muscleForModelMuscle("Chest", "x")).toBe("chest");
    expect(muscleForModelMuscle("Neck", "x")).toBeNull();
  });
});

describe("workout", () => {
  it("creates from nothing and from a template", () => {
    expect(createWorkout("Morning", 5)).toMatchObject({ name: "Morning", notes: "", exercises: [] });
    const template = toTemplate(workout("Push", 1, [entry("bench", [set({ weight: 50, rpe: 8, done: true })])]));
    const started = createWorkout("Morning", 5, template);
    expect(started.name).toBe("Push");
    expect(started.exercises[0]!.sets[0]).toMatchObject({ weight: 50, rpe: null, done: false });
    expect(copyExercises(started.exercises)[0]!.id).not.toBe(started.exercises[0]!.id);
    expect(toTemplate(started, "t").id).toBe("t");
    expect(createSet().type).toBe("normal");
  });

  it("knows which values a set needs", () => {
    expect(isLoggable(set({ reps: 5 }), "weightReps")).toBe(false);
    expect(isLoggable(set({ reps: 5, weight: 1 }), "weightReps")).toBe(true);
    expect(isLoggable(set({ reps: 5 }), "weightedBodyweight")).toBe(true);
    expect(isLoggable(set({ reps: 5 }), "assisted")).toBe(true);
    expect(isLoggable(set({ distance: 5 }), "distanceDuration")).toBe(true);
    expect(isLoggable(set({ seconds: 5 }), "distanceDuration")).toBe(true);
    expect(isLoggable(set(), "distanceDuration")).toBe(false);
  });

  it("keeps only ticked sets when finishing", () => {
    const running = workout("a", 1, [entry("bench", [set({ done: true }), set()]), entry("row", [set()])]);
    expect(finishWorkout(running, 9)).toMatchObject({ endedAt: 9, exercises: [{ sets: [{ done: true }] }] });
    expect(finishWorkout(workout("b", 1, []), 9)).toBeNull();
  });

  it("links and splits supersets", () => {
    const list = ["a", "b", "c", "d"].map((id) => entry(id, []));
    const ab = toggleSuperset(list, 0);
    expect(ab[0]!.supersetId).toBe(ab[1]!.supersetId);
    expect([restsAfter(ab, 0), restsAfter(ab, 1), restsAfter(ab, 2)]).toEqual([false, true, true]);
    const abc = toggleSuperset(ab, 1);
    expect(abc[2]!.supersetId).toBe(ab[0]!.supersetId);
    const split = toggleSuperset(abc, 0);
    expect(split[0]!.supersetId).toBeNull();
    expect(split[1]!.supersetId).toBe(split[2]!.supersetId);
    const merged = toggleSuperset(toggleSuperset(toggleSuperset(list, 0), 2), 1);
    expect(new Set(merged.map((item) => item.supersetId)).size).toBe(1);
    const joinBelow = toggleSuperset(toggleSuperset(list, 1), 0);
    expect(joinBelow[0]!.supersetId).toBe(joinBelow[2]!.supersetId);
    expect(toggleSuperset(list, 3)).toBe(list);
    expect(restsAfter(list, 9)).toBe(true);
  });
});

describe("stats", () => {
  const first = workout("first", 1, [
    entry("bench", [set({ type: "warmup", weight: 200, reps: 1 }), set({ weight: 80, reps: 5 })]),
  ]);
  const second = workout("second", 2, [entry("bench", [set({ weight: 80, reps: 5 })])]);

  it("looks through a history only once", () => {
    const history = [workout("a", 1, [entry("bench", [set()])]), workout("b", 2, [entry("bench", [set()])])];
    const sessions = sessionsOf(history, "bench");
    expect(sessions.map((session) => session.workoutId)).toEqual(["b", "a"]);
    expect(sessionsOf(history, "bench")).toBe(sessions);
    // A saved workout makes a new list
    expect(sessionsOf([...history, workout("c", 3, [entry("bench", [set()])])], "bench")).toHaveLength(3);
  });

  it("builds sessions and records from working sets", () => {
    const sessions = sessionsOf([first, second, workout("other", 3, [])], "bench");
    expect(sessions.map((item) => item.workoutId)).toEqual(["second", "first"]);
    const records = recordsOf(sessions, "weightReps");
    expect(records.find((item) => item.key === "maxWeight")).toMatchObject({ value: 80, startedAt: 1 });
    expect(records).toHaveLength(4);
    for (const measurement of [
      "reps",
      "duration",
      "weightDuration",
      "distanceDuration",
      "assisted",
      "weightedBodyweight",
    ] as const) {
      expect(() => recordsOf(sessions, measurement)).not.toThrow();
    }
    expect(recordsOf(sessionsOf([workout("e", 1, [entry("x", [set()])])], "x"), "weightReps")).toEqual([]);
    expect(
      recordsOf(
        sessionsOf([workout("c", 1, [entry("x", [set({ distance: 10, seconds: 3 })])])], "x"),
        "distanceDuration",
      ),
    ).toHaveLength(2);
  });

  it("estimates the 1RM", () => {
    expect([estimate1RM(100, 0), estimate1RM(100, 1), estimate1RM(90, 10)]).toEqual([0, 100, 120]);
  });

  it("sums volume without warm-ups, unticked sets and non-volume exercises", () => {
    const mixed = workout("v", 1, [
      entry("bench", [
        set({ weight: 10, reps: 2, done: true }),
        set({ weight: 10, reps: 2 }),
        set({ type: "warmup", weight: 10, reps: 2, done: true }),
        set({ done: true }),
      ]),
      entry("dip", [set({ weight: 30, reps: 5, done: true })]),
    ]);
    expect(workoutVolume(mixed, (id) => (id === "dip" ? "assisted" : "weightReps"))).toBe(20);
  });

  it("matches previous sets by kind", () => {
    const last = sessionsOf([first], "bench")[0];
    const matched = previousSets(last, [set(), set(), set({ type: "warmup" })]);
    expect(matched.map((item) => item?.weight ?? null)).toEqual([80, null, 200]);
    expect(previousSets(undefined, [set()])).toEqual([null]);
  });
});

describe("backup", () => {
  const data: AppData = {
    settings: DEFAULT_SETTINGS,
    workouts: [workout("a", 1, [])],
    templates: [],
    customExercises: [bench],
    body: [],
    programmes: [],
  };

  it("round-trips and merges without removing", () => {
    const backup = readBackup(writeBackup(data, 7));
    expect(backup).toMatchObject({ exportedAt: 7, version: BACKUP_VERSION });
    const merged = mergeData({ ...data, workouts: [workout("b", 2, [])] }, backup);
    expect(merged.workouts.map((item) => item.id)).toEqual(["b", "a"]);
    expect(merged.customExercises).toHaveLength(1);
  });

  it.each(["nonsense", "null", '{"app":"other"}', '{"app":"gym-tracker"}', '{"app":"gym-tracker","version":1}'])(
    "rejects %s",
    (text) => expect(() => readBackup(text)).toThrow("notBackup"),
  );

  it("rejects a newer version and broken lists", () => {
    const good = JSON.parse(writeBackup(data, 1)) as Record<string, unknown>;
    expect(() => readBackup(JSON.stringify({ ...good, version: 99 }))).toThrow("tooNew");
    for (const broken of [{ templates: [1] }, { customExercises: [{}] }, { settings: 1 }, { workouts: [null] }]) {
      expect(() => readBackup(JSON.stringify({ ...good, ...broken }))).toThrow("notBackup");
    }
  });
});
