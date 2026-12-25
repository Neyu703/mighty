import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { readTrackerCsv } from "../../src/core/formats";
import { parseTwelveHour } from "../../src/core/formats/stronglifts";

// All fixtures are invented
const fixture = (name: string): string => readFileSync(new URL(`../fixtures/${name}.csv`, import.meta.url), "utf8");

const setsOf = (text: string) =>
  readTrackerCsv(text).log.workouts.flatMap((workout) =>
    workout.exercises.flatMap((entry) => entry.sets.map((set) => [entry.name, set.weight, set.reps])),
  );

describe("experimental imports", () => {
  it("reads StrongLifts, leaving out sets that were not done", () => {
    const { format, log } = readTrackerCsv(fixture("stronglifts"));
    expect([format.id, format.experimental, log.unit]).toEqual(["stronglifts", true, "kg"]);
    expect(log.workouts.map((item) => [item.name, item.duration, item.startedAt])).toEqual([
      ["Workout A", 2700, new Date(2025, 2, 3, 18, 5).getTime()],
      ["Workout B", 0, new Date(2025, 2, 5, 12).getTime()],
    ]);
    expect(log.workouts[0]!.exercises[0]!.notes).toBe("felt good");
    expect(setsOf(fixture("stronglifts"))).toEqual([
      ["Squat", 60, 5],
      ["Squat", 60, 5],
      ["Bench Press", 40, 5],
      ["Deadlift", 80, 5],
    ]);
  });

  it("reads pounds, missing names and odd rows of StrongLifts", () => {
    const header = "Date (yyyy/mm/dd),Exercise,Set 1 (Reps),Set 1 (LB),Set 2 (Reps)";
    const { log } = readTrackerCsv(`${header}\n2025/01/01,Row,5,,1\n2025/01/01,,5,50,`);
    expect([log.unit, log.workouts[0]!.name]).toEqual(["lb", "StrongLifts"]);
    expect(setsOf(`${header}\n2025/01/01,Row,5,,1`)).toEqual([["Row", null, 5]]);
    expect(() => readTrackerCsv("Date (yyyy/mm/dd),Set 1 (Reps)\n2025/01/01,5")).toThrow("noData");
  });

  it("reads 12 and 24 hour times", () => {
    expect(["12:00 AM", "12:30 pm", "10:56 PM", "7:05", "25:00", "1:99", "x"].map(parseTwelveHour)).toEqual([
      "00:00",
      "12:30",
      "22:56",
      "07:05",
      "",
      "",
      "",
    ]);
  });

  it("reads JEFIT's sections and leaves the unit open", () => {
    const { format, log } = readTrackerCsv(fixture("jefit"));
    expect([format.id, log.unit]).toEqual(["jefit", null]);
    expect(log.workouts.map((item) => [item.startedAt, item.duration])).toEqual([
      [1741021500000, 2700],
      [new Date(2025, 2, 5, 12).getTime(), 0],
    ]);
    expect(setsOf(fixture("jefit"))).toEqual([
      ["Barbell Squat", 60, 5],
      ["Barbell Squat", 62.5, 5],
      ["Pull Up", null, 8],
      ["Pull Up", null, 6],
      ["Barbell Deadlift", 80, 5],
    ]);
  });

  it("reads JEFIT without sessions or usable rows", () => {
    const logs = "### EXERCISE LOGS ###\nename,mydate,logs\n";
    expect(setsOf(`${logs}Row,2025-01-01,20x5`)).toEqual([["Row", 20, 5]]);
    expect(() => readTrackerCsv(`${logs},2025-01-01,20x5`)).toThrow("noData");
    const untimed = `### WORKOUT SESSIONS ###\n_id,starttime\n1,1741021500\n${logs.replace("ename", "belongsession,ename")}1,Row,2025-03-03,20x5`;
    expect(readTrackerCsv(untimed).log.workouts[0]!.duration).toBe(0);
    expect(() => readTrackerCsv("### EXERCISE LOGS ###\nbelongsession\n1")).toThrow("noData");
  });

  it("reads Liftosaur in one unit and only what was done", () => {
    const { format, log } = readTrackerCsv(fixture("liftosaur"));
    expect([format.id, log.unit, log.workouts[0]!.name]).toEqual(["liftosaur", "kg", "Day 1"]);
    const [squat, plank] = log.workouts[0]!.exercises;
    expect(squat).toMatchObject({ notes: "deep", sets: [{ type: "warmup" }, { weight: 45.36, rpe: 8 }] });
    expect(plank!.sets).toMatchObject([{ seconds: 45, reps: null, weight: null }]);
  });

  it("reads Liftosaur without units or day names", () => {
    const { log } = readTrackerCsv("Workout DateTime,Exercise,Completed Reps\n2025-01-01T10:00:00Z,Dip,5");
    expect([log.unit, log.workouts[0]!.name]).toEqual([null, "Liftosaur"]);
  });
});
