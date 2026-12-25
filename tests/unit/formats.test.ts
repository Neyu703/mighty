import { describe, expect, it } from "vitest";
import { FORMATS, lossesOf, readTrackerCsv, TARGET_IDS, TARGETS } from "../../src/core/formats";
import { exchangeOf } from "../../src/core/formats/exchange";
import { parseFitbodDate } from "../../src/core/formats/fitbod";
import { parseHevyDate } from "../../src/core/formats/hevy";
import { parseDuration } from "../../src/core/formats/strong";
import type { ExchangeLog, Format } from "../../src/core/formats/types";
import { inferMeasurement, planImport } from "../../src/core/importing";
import type { Workout } from "../../src/core/types";
import { bench, entry, set, workout } from "./data";

// All rows are invented
const OLD = [
  "Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,RPE",
  '2022-02-28 11:49:43,"Pull",42m,"Bench Press (Barbell)",W,20,10,0,0,',
  '2022-02-28 11:49:43,"Pull",42m,"Bench Press (Barbell)",1,"60,5",8,0,0,8',
  "2022-02-28 11:49:43,Pull,42m,Bench Press (Barbell),Rest Timer,0,0,0,90,",
  "2022-02-28 11:49:43,Pull,42m,Running,1,0,0,3.5,600,",
  "2022-02-28 11:49:43,Pull,42m,Empty Bar,1,0,5,0,0,0",
  "2022-03-01 11:00:00,Pull,x,Odd Press,D,abc,5,0,0,",
].join("\n");
const WITH_NOTES = OLD.replace("Seconds,RPE", "Seconds,Notes,Workout Notes,RPE")
  .split("\n")
  .map((line, index) => (index === 0 ? line : line.replace(/,(\d*)$/, ',set note,"day note",$1')))
  .join("\n");

const read = (text: string): ExchangeLog => readTrackerCsv(text).log;

/** Every set of a file with the names of what it belongs to. */
const flat = (log: ExchangeLog) =>
  log.workouts.flatMap((item) =>
    item.exercises.flatMap((e) => e.sets.map((s) => ({ ...s, exercise: e.name, rest: e.restSeconds }))),
  );

const writeTrackerCsv = (format: Format, workouts: Workout[], nameOf: (id: string) => string, unit: "kg" | "lb") =>
  format.write(exchangeOf(workouts, nameOf, unit));

const losses = (workouts: Workout[], format: Format) =>
  lossesOf(
    exchangeOf(workouts, (id) => id, "kg"),
    format,
  );

const plan = (text: string, existing: Workout[] = [], unit: "kg" | "lb" = "kg") =>
  planImport(read(text), unit, [bench], existing);

describe("reading", () => {
  it("reads the old Strong format without unit and rest timers", () => {
    const { format, log } = readTrackerCsv(OLD);
    expect([format.id, log.unit, flat(log).length]).toEqual(["strong", null, 5]);
    expect(flat(log)[2]).toMatchObject({ distance: 3500 });
  });

  it("detects units and metres in the new Strong format", () => {
    const header =
      "Workout #;Date;Workout Name;Duration (sec);Exercise Name;Set Order;Weight (lb);Reps;RPE;Distance (meters)";
    const log = read(`${header}\n1;2022-01-01 10:00:00;A;60;Run;F;100;5;;200\n1;;A;60;Run;1;1;1;;0`);
    expect(log.unit).toBe("lb");
    expect(flat(log)).toMatchObject([{ distance: 200, rpe: null, type: "failure" }]);
    expect(read(`${header.replace("(lb)", "(kg)")}\n1;2022-01-01 10:00:00;A;60;Run;1;1;1;;0`).unit).toBe("kg");
  });

  it("reads Hevy in both unit systems", () => {
    const header = "title,start_time,end_time,exercise_title,superset_id,set_type,weight_kg,reps,distance_km,rpe";
    const log = read(
      `${header}\nA,"22 Dec 2025, 08:00","22 Dec 2025, 08:37",Row,0,dropset,20,5,1,8\nB,x,y,Row,,odd,1,1,,`,
    );
    expect(log.workouts[0]).toMatchObject({ duration: 2220, exercises: [{ superset: "0" }] });
    expect(flat(log)[0]).toMatchObject({ type: "drop", distance: 1000 });
    expect(log.workouts[1]).toMatchObject({ duration: 0, exercises: [{ sets: [{ type: "normal" }] }] });
    const imperial = read(
      `${header.replace("weight_kg", "weight_lbs").replace("distance_km", "distance_miles")}\nA,"1 Jan 2025, 08:00",,Row,,normal,100,5,1,`,
    );
    expect([imperial.unit, flat(imperial)[0]!.distance]).toEqual(["lb", 1609.344]);
    expect(parseHevyDate("32 Foo 2025, 08:00")).toBeNaN();
  });

  it("reads FitNotes with the unit in a column or header", () => {
    const current = "Date,Exercise,Category,Weight,Weight Unit,Reps,Distance,Distance Unit,Time,Comment";
    const log = read(`${current}\n2025-01-01,Squat,Legs,100,lbs,5,2,mi,0:01:30,ok`);
    expect(log.unit).toBe("lb");
    expect(flat(log)).toMatchObject([{ seconds: 90, distance: 3218.688, notes: "ok" }]);
    const old = "Date,Exercise,Category,Weight (kgs),Reps,Distance,Distance Unit,Time";
    expect(read(`${old}\n2025-01-01,Squat,Legs,100,5,1,,`).unit).toBe("kg");
    expect(read(`${old.replace(" (kgs)", "")}\n2025-01-01,Squat,Legs,100,5,,,`).unit).toBeNull();
    expect(FORMATS.fitnotes.read({ text: "", rows: [], headers: [] }).workouts).toEqual([]);
  });

  it("ignores a rest timer without a set before it", () => {
    const log = read("Date,Exercise Name,Set Order,Seconds\nd,Row,Rest Timer,90\nd,Row,1,0");
    expect(flat(log).map((s) => s.rest)).toEqual([null]);
  });

  it("reads Fitbod with warm-ups", () => {
    const header = "Date,Exercise,Reps,Weight(kg),Duration(s),Distance(m),Incline,Resistance,isWarmup,Note,multiplier";
    const { format, log } = readTrackerCsv(
      `${header}\n2025-01-31 18:04:05 +0000,Deadlift,5,100,0,0,2,3,true,go,1\n2025-01-31 18:04:05 +0000,Deadlift,5,140,0,0,0,0,false,,1`,
    );
    expect([format.id, log.unit]).toEqual(["fitbod", "kg"]);
    expect(flat(log).map((s) => [s.type, s.weight, s.notes, s.incline, s.level])).toEqual([
      ["warmup", 100, "go", 2, 3],
      ["normal", 140, "", null, null],
    ]);
    expect(log.workouts[0]!.startedAt).toBe(Date.UTC(2025, 0, 31, 18, 4, 5));
    expect(parseFitbodDate("2025-01-31T18:04Z")).toBe(Date.UTC(2025, 0, 31, 18, 4));
    expect(parseFitbodDate("2025-01-31 18:04")).toBe(new Date(2025, 0, 31, 18, 4).getTime());
    expect(parseFitbodDate("x")).toBeNaN();
  });

  it("rejects other files", () => {
    expect(() => readTrackerCsv("a,b\n1,2")).toThrow("unknownFormat");
    expect(() => readTrackerCsv("")).toThrow("noData");
    expect(() => readTrackerCsv("Date,Exercise Name,Set Order\n,x,1")).toThrow("noData");
  });

  it("parses durations and infers measurements", () => {
    expect(["2520", "1h 8m", "42m", "5s", "x"].map(parseDuration)).toEqual([2520, 4080, 2520, 5, 0]);
    const values = { weight: null, reps: 0, distance: 0, seconds: 0 };
    expect(inferMeasurement("Dip (Assisted)", [values])).toBe("assisted");
    expect(inferMeasurement("a", [{ ...values, reps: 1, weight: 1 }])).toBe("weightReps");
    expect(inferMeasurement("a", [{ ...values, reps: 1 }])).toBe("reps");
    expect(inferMeasurement("a", [{ ...values, distance: 1 }])).toBe("distanceDuration");
    expect(inferMeasurement("a", [{ ...values, weight: 1, seconds: 1 }])).toBe("weightDuration");
    expect(inferMeasurement("a", [{ ...values, seconds: 1 }])).toBe("duration");
  });
});

describe("planning an import", () => {
  it("creates unknown exercises or uses the mapping", () => {
    const result = plan(OLD);
    expect(result.added).toHaveLength(2);
    expect(result.unknown).toEqual(["Running", "Empty Bar", "Odd Press"]);
    expect(result.exercises).toHaveLength(3);
    expect(result.added[0]!.exercises[0]!.sets[1]).toMatchObject({ weight: 60.5, reps: 8, rpe: 8 });
    const mapped = planImport(read(OLD), "kg", [bench], [], { "Odd Press": bench.id });
    expect(mapped.exercises).toHaveLength(2);
    expect(mapped.added[1]!.exercises[0]!.exerciseId).toBe(bench.id);
  });

  it("never adds a workout twice and takes over notes from a fuller export", () => {
    const first = plan(OLD);
    const known = [bench, ...first.exercises];
    const again = planImport(read(OLD), "kg", known, first.added);
    expect(again).toMatchObject({ added: [], completed: [], unchanged: 2 });
    const fuller = planImport(read(WITH_NOTES), "kg", known, first.added);
    expect(fuller.added).toEqual([]);
    expect(fuller.completed).toHaveLength(2);
    expect(fuller.completed[0]).toMatchObject({ id: first.added[0]!.id, notes: "day note" });
    expect(fuller.completed[0]!.exercises[0]!.sets[0]!.notes).toBe("set note");
    expect(planImport(read(WITH_NOTES), "kg", known, fuller.completed).unchanged).toBe(2);
    const shorter = { ...first.added[0]!, exercises: [entry("gone", [set()])] };
    expect(planImport(read(OLD), "kg", known, [shorter]).unchanged).toBe(1);
  });

  it("converts pounds, keeps zero weight for lifts and counts unreadable dates", () => {
    const result = plan(
      "Date,Exercise Name,Set Order,Weight,Reps\nnonsense,Bench Press (Barbell),1,10,1\n2022-01-01 10:00:00,Bench Press (Barbell),1,0,5",
      [],
      "lb",
    );
    expect(result.unreadable).toBe(1);
    expect(result.added[0]!.exercises[0]!.sets[0]!.weight).toBe(0);
  });
});

describe("writing", () => {
  const start = new Date("2022-05-05T07:08:00").getTime();
  const full: Workout = {
    ...workout('Push; "A", B', start, [
      entry(
        "bench",
        [set({ type: "warmup", reps: 5, weight: 20 }), set({ reps: 5, weight: 60, rpe: 9, notes: "n", side: "left" })],
        "s",
      ),
      { ...entry("run", [set({ type: "drop", distance: 1500, seconds: 60 })], "s"), notes: "steady" },
    ]),
    notes: "line one\nline two",
  };
  const running = { ...workout("B", start - 86_400_000, [entry("bench", [set({ reps: 1 })])]), endedAt: null };
  const names = (id: string) => (id === "bench" ? bench.name : "Running");
  const idOf = (exercises: { id: string; name: string }[], id: string) =>
    id === "bench" ? bench.name : exercises.find((item) => item.id === id)!.name;
  /** Everything a user would notice, without the generated ids. */
  const content = (workouts: Workout[], exercises: { id: string; name: string }[] = []) =>
    workouts.map((item) => ({
      name: item.name,
      startedAt: item.startedAt,
      notes: item.notes,
      exercises: item.exercises.map((e) => ({
        name: exercises.length ? idOf(exercises, e.exerciseId) : names(e.exerciseId),
        sets: e.sets.map((s) => [s.type, s.weight ?? 0, s.reps, s.distance, s.seconds, s.rpe]),
      })),
    }));

  it.each(["strong", "hevy"] as const)("survives a round trip through %s", (id) => {
    const format = FORMATS[id];
    const once = planImport(read(writeTrackerCsv(format, [full, running], names, "kg")), "kg", [bench], []);
    const onceNames = [bench, ...once.exercises];
    expect(content(once.added, onceNames)).toEqual(content([running, full]));
    const text = writeTrackerCsv(format, once.added, (x) => idOf(onceNames, x), "kg");
    const twice = planImport(read(text), "kg", [bench], []);
    expect(content(twice.added, [bench, ...twice.exercises])).toEqual(content(once.added, onceNames));
    expect(planImport(read(text), "kg", onceNames, once.added).unchanged).toBe(2);
    if (id === "hevy") {
      const [first, second] = once.added[1]!.exercises;
      expect(first!.supersetId).toBe(second!.supersetId);
      expect(second!.notes).toBe("steady");
    }
  });

  it("keeps rest times and repeated blocks in Strong's format", () => {
    const original = workout("A", start, [
      { ...entry("bench", [set({ reps: 5, weight: 60 }), set({ reps: 5, weight: 60 })]), restSeconds: 120 },
      entry("run", [set({ seconds: 60 })]),
      entry("bench", [set({ reps: 3, weight: 80 })]),
    ]);
    const text = writeTrackerCsv(FORMATS.strong, [original], names, "kg");
    const result = planImport(read(text), "kg", [bench], []);
    expect(result.added[0]!.exercises.map((e) => [e.sets.length, e.restSeconds])).toEqual([
      [2, 120],
      [1, null],
      [1, null],
    ]);
    expect(losses([original], FORMATS.hevy)).toEqual(["restTimes"]);
    // Rest times reach a workout that was stored without them; an exercise done twice stays apart
    const bare = result.added.map((item) => ({
      ...item,
      exercises: item.exercises.map((e) => ({ ...e, restSeconds: null })),
    }));
    const completed = planImport(read(text), "kg", [bench, ...result.exercises], bare).completed;
    expect(completed[0]!.exercises.map((e) => e.restSeconds)).toEqual([120, null, null]);
  });

  it("creates no exercise for workouts that are already stored", () => {
    const first = plan(OLD);
    const again = planImport(read(OLD), "kg", [bench], first.added);
    expect([again.exercises, again.unchanged]).toEqual([[], 2]);
  });

  it("says beforehand what gets lost", () => {
    expect(losses([full], FORMATS.strong)).toEqual(["supersets", "sides"]);
    expect(losses([full], FORMATS.hevy)).toEqual(["sides", "setNotes"]);
    expect(losses([full], FORMATS.fitnotes)).toEqual([
      "workoutNames",
      "times",
      "workoutNotes",
      "exerciseNotes",
      "rpe",
      "warmups",
      "dropSets",
      "supersets",
      "sides",
    ]);
    expect(losses([full], FORMATS.fitbod)).not.toContain("warmups");
    expect(losses([], FORMATS.fitnotes)).toEqual([]);
  });

  it("writes exercise notes as Strong does, and reads them back", () => {
    const text = writeTrackerCsv(FORMATS.strong, [full], names, "kg");
    expect(text).toContain('"Running";"Note";"";"";"";"";"";"steady"');
    const back = read(text);
    expect(back.workouts[0]!.exercises.map((e) => [e.notes, e.sets.length])).toEqual([
      ["", 2],
      ["steady", 1],
    ]);
  });

  it("clears the empty sets an earlier import made out of note rows", () => {
    const head = "Date,Workout Name,Exercise Name,Set Order,Weight,Reps,Notes";
    const row = "2022-01-01 10:00:00,A,Bench Press (Barbell),1,50,5,";
    const file = `${head}\n2022-01-01 10:00:00,A,Bench Press (Barbell),Note,,,wide grip\n${row}`;
    const stored = plan(`${head}\n${row}`).added;
    const empty = set({ weight: 0, reps: null });
    const phantom = stored.map((w) => ({
      ...w,
      exercises: w.exercises.map((e) => ({ ...e, sets: [empty, ...e.sets] })),
    }));
    const [fixed] = planImport(read(file), "kg", [bench], phantom).completed;
    expect(fixed!.exercises[0]).toMatchObject({ notes: "wide grip", sets: [{ weight: 50, reps: 5 }] });
    expect(planImport(read(`${head}\n${row}`), "kg", [bench], phantom).completed[0]!.exercises[0]!.sets).toHaveLength(
      1,
    );
  });

  it("writes FitNotes and Fitbod files that read back the same", () => {
    const lifted = workout("A", start, [
      entry("bench", [set({ reps: 5, weight: 60, notes: "n" })]),
      entry("run", [set({ distance: 1500, seconds: 3725 })]),
    ]);
    for (const format of [FORMATS.fitnotes, FORMATS.fitbod]) {
      for (const unit of ["kg", "lb"] as const) {
        const back = read(writeTrackerCsv(format, [lifted], names, unit));
        const [first, second] = flat(back);
        expect([first!.exercise, first!.reps, first!.notes]).toEqual([bench.name, 5, "n"]);
        expect([second!.distance, second!.seconds, second!.weight]).toEqual([1500, 3725, null]);
      }
    }
    const fitbod = read(writeTrackerCsv(FORMATS.fitbod, [lifted], names, "lb"));
    expect([fitbod.workouts[0]!.startedAt, fitbod.unit, flat(fitbod)[0]!.weight! > 59.9]).toEqual([start, "kg", true]);
    const level = workout("B", start, [entry("run", [{ ...set({ seconds: 5 }), level: 4, incline: 2 }])]);
    expect(flat(read(writeTrackerCsv(FORMATS.fitbod, [level], names, "kg")))[0]).toMatchObject({
      level: 4,
      incline: 2,
    });
    const restored = planImport(read(writeTrackerCsv(FORMATS.fitbod, [level], names, "kg")), "kg", [bench], []);
    expect(restored.added[0]!.exercises[0]!.sets[0]).toMatchObject({ level: 4, incline: 2 });
  });

  it("offers every target a file that its adapter reads back", () => {
    for (const id of TARGET_IDS) {
      const { format } = TARGETS[id];
      expect(readTrackerCsv(writeTrackerCsv(format, [full], names, "kg")).format).toBe(format);
    }
    expect([TARGETS.hevy.format.id, TARGETS.hevy.unit]).toEqual(["strong", "kg"]);
    // A file that never said its unit is written as kilograms
    const unitless = { ...exchangeOf([full], names, "kg"), unit: null };
    for (const format of Object.values(FORMATS)) {
      expect(format.write(unitless)).toBe(format.write({ ...unitless, unit: "kg" }));
    }
  });
});
