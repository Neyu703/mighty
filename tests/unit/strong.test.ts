import { describe, expect, it } from "vitest";
import { buildImport, inferMeasurement, parseDuration, readStrongCsv, writeStrongCsv } from "../../src/core/strong";
import { bench, entry, set, workout } from "./data";

const OLD = [
  "Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,Notes,Workout Notes,RPE",
  '2022-02-28 11:49:43,"Pull",42m,"Bench Press (Barbell)",W,20,10,0,0,"","good",',
  '2022-02-28 11:49:43,"Pull",42m,"Bench Press (Barbell)",1,"60,5",8,0,0,"hard","",8',
  "2022-02-28 11:49:43,Pull,42m,Bench Press (Barbell),Rest Timer,0,0,0,90,,,",
  "2022-02-28 11:49:43,Pull,42m,Running,1,0,0,3.5,600,,,",
  "2022-02-28 11:49:43,Pull,42m,Empty Bar,1,0,5,0,0,,,0",
  "2022-03-01 11:00:00,Pull,x,Odd Press,D,abc,5,0,0,,,",
].join("\n");

describe("reading Strong exports", () => {
  it("reads the old format", () => {
    const file = readStrongCsv(OLD);
    expect(file.unit).toBeNull();
    expect(file.sets).toHaveLength(5);
    expect(file.sets[2]).toMatchObject({ distance: 3500 });
  });

  it("detects units and metres in the new format", () => {
    const header =
      "Workout #;Date;Workout Name;Duration (sec);Exercise Name;Set Order;Weight (lb);Reps;RPE;Distance (meters)";
    const file = readStrongCsv(`${header}\n1;2022-01-01 10:00:00;A;60;Run;F;100;5;;200`);
    expect(file).toMatchObject({ unit: "lb", sets: [{ distance: 200, rpe: null, duration: 60, notes: "" }] });
    expect(readStrongCsv(`${header.replace("(lb)", "(kg)")}\n1;2022-01-01 10:00:00;A;60;Run;1;1;1;;0`).unit).toBe("kg");
  });

  it("copes with a file without a weight column", () => {
    expect(readStrongCsv("Date,Exercise Name,Reps\n2022-01-01 10:00:00,Push Up,5").unit).toBeNull();
  });

  it("rejects other files", () => {
    expect(() => readStrongCsv("a,b\n1,2")).toThrow("notStrong");
    expect(() => readStrongCsv("")).toThrow("noData");
    expect(() => readStrongCsv("Date,Exercise Name\n,x")).toThrow("noData");
  });

  it("parses durations", () => {
    expect([
      parseDuration("2520"),
      parseDuration("1h 8m"),
      parseDuration("42m"),
      parseDuration("5s"),
      parseDuration("x"),
    ]).toEqual([2520, 4080, 2520, 5, 0]);
  });

  it("infers measurements", () => {
    const values = { weight: 0, reps: 0, distance: 0, seconds: 0 };
    expect(inferMeasurement("Dip (Assisted)", [values])).toBe("assisted");
    expect(inferMeasurement("a", [{ ...values, reps: 1, weight: 1 }])).toBe("weightReps");
    expect(inferMeasurement("a", [{ ...values, reps: 1 }])).toBe("reps");
    expect(inferMeasurement("a", [{ ...values, distance: 1 }])).toBe("distanceDuration");
    expect(inferMeasurement("a", [{ ...values, weight: 1, seconds: 1 }])).toBe("weightDuration");
    expect(inferMeasurement("a", [{ ...values, seconds: 1 }])).toBe("duration");
  });
});

describe("importing", () => {
  it("matches known exercises, creates the others and skips duplicates", () => {
    const file = readStrongCsv(OLD);
    const result = buildImport(file, "kg", [bench], []);
    expect(result.workouts).toHaveLength(2);
    expect(result.exercises.map((item) => item.name)).toEqual(["Running", "Empty Bar", "Odd Press"]);
    const [pull] = result.workouts;
    expect(pull).toMatchObject({ notes: "good", endedAt: pull!.startedAt + 2_520_000 });
    expect(pull!.exercises[0]!.sets[1]).toMatchObject({ weight: 60.5, reps: 8, rpe: 8, notes: "hard" });
    expect(pull!.exercises[1]!.sets[0]).toMatchObject({ distance: 3500, seconds: 600, reps: null, weight: null });
    const again = buildImport(file, "kg", [bench, ...result.exercises], result.workouts);
    expect(again).toMatchObject({ workouts: [], exercises: [], skipped: 2 });
  });

  it("converts pounds, keeps zero weight for lifts and skips unreadable dates", () => {
    const file = readStrongCsv(
      "Date,Exercise Name,Set Order,Weight,Reps\nnonsense,Bench Press (Barbell),1,10,1\n2022-01-01 10:00:00,Bench Press (Barbell),1,0,5",
    );
    const result = buildImport(file, "lb", [bench], []);
    expect(result.skipped).toBe(1);
    expect(result.workouts[0]!.exercises[0]!.sets[0]!.weight).toBe(0);
  });
});

describe("exporting", () => {
  it("writes a file the importer reads back", () => {
    const done = workout('Push; "A"', new Date("2022-05-05T07:08:09").getTime(), [
      entry("bench", [set({ type: "warmup", reps: 5, weight: 20 }), set({ reps: 5, weight: 60, rpe: 9 })]),
    ]);
    const running = { ...workout("B", 0, [entry("bench", [set()])]), endedAt: null };
    const csv = writeStrongCsv([done, running], () => bench.name, "kg");
    const file = readStrongCsv(csv);
    expect(file.unit).toBe("kg");
    expect(file.sets.map((item) => item.marker)).toEqual(["1", "W", "1"]);
    expect(file.sets[2]).toMatchObject({ workout: 'Push; "A"', weight: 60, rpe: 9 });
  });
});
