import { describe, expect, it } from "vitest";
import { FORMATS, lossesOf, readTrackerCsv, writeTrackerCsv } from "../../src/core/formats";
import { parseFitbodDate } from "../../src/core/formats/fitbod";
import { parseHevyDate } from "../../src/core/formats/hevy";
import { parseDuration } from "../../src/core/formats/strong";
import type { Format } from "../../src/core/formats/types";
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

const plan = (text: string, existing: Workout[] = [], unit: "kg" | "lb" = "kg") =>
  planImport(readTrackerCsv(text), unit, [bench], existing);

describe("reading", () => {
  it("reads the old Strong format without unit and rest timers", () => {
    const file = readTrackerCsv(OLD);
    expect([file.format.id, file.unit, file.sets.length]).toEqual(["strong", null, 5]);
    expect(file.sets[2]).toMatchObject({ distance: 3500 });
  });

  it("detects units and metres in the new Strong format", () => {
    const header =
      "Workout #;Date;Workout Name;Duration (sec);Exercise Name;Set Order;Weight (lb);Reps;RPE;Distance (meters)";
    const file = readTrackerCsv(`${header}\n1;2022-01-01 10:00:00;A;60;Run;F;100;5;;200\n1;;A;60;Run;1;1;1;;0`);
    expect(file).toMatchObject({ unit: "lb", sets: [{ distance: 200, rpe: null, type: "failure" }] });
    expect(readTrackerCsv(`${header.replace("(lb)", "(kg)")}\n1;2022-01-01 10:00:00;A;60;Run;1;1;1;;0`).unit).toBe(
      "kg",
    );
  });

  it("reads Hevy in both unit systems", () => {
    const header = "title,start_time,end_time,exercise_title,superset_id,set_type,weight_kg,reps,distance_km,rpe";
    const file = readTrackerCsv(
      `${header}\nA,"22 Dec 2025, 08:00","22 Dec 2025, 08:37",Row,0,dropset,20,5,1,8\nB,x,y,Row,,odd,1,1,,`,
    );
    expect(file.sets[0]).toMatchObject({ duration: 2220, type: "drop", distance: 1000, superset: "0" });
    expect(file.sets[1]).toMatchObject({ duration: 0, type: "normal" });
    const imperial = readTrackerCsv(
      `${header.replace("weight_kg", "weight_lbs").replace("distance_km", "distance_miles")}\nA,"1 Jan 2025, 08:00",,Row,,normal,100,5,1,`,
    );
    expect([imperial.unit, imperial.sets[0]!.distance]).toEqual(["lb", 1609.344]);
    expect(parseHevyDate("32 Foo 2025, 08:00")).toBeNaN();
  });

  it("reads FitNotes with the unit in a column or header", () => {
    const current = "Date,Exercise,Category,Weight,Weight Unit,Reps,Distance,Distance Unit,Time,Comment";
    const file = readTrackerCsv(`${current}\n2025-01-01,Squat,Legs,100,lbs,5,2,mi,0:01:30,ok`);
    expect(file).toMatchObject({ unit: "lb", sets: [{ seconds: 90, distance: 3218.688, notes: "ok" }] });
    const old = "Date,Exercise,Category,Weight (kgs),Reps,Distance,Distance Unit,Time";
    expect(readTrackerCsv(`${old}\n2025-01-01,Squat,Legs,100,5,1,,`).unit).toBe("kg");
    expect(readTrackerCsv(`${old.replace(" (kgs)", "")}\n2025-01-01,Squat,Legs,100,5,,,`).unit).toBeNull();
    expect(FORMATS.fitnotes.read([]).sets).toEqual([]);
  });

  it("ignores a rest timer without a set before it", () => {
    const file = readTrackerCsv("Date,Exercise Name,Set Order,Seconds\nd,Row,Rest Timer,90\nd,Row,1,0");
    expect(file.sets.map((s) => s.rest)).toEqual([undefined]);
  });

  it("reads Fitbod with warm-ups", () => {
    const header = "Date,Exercise,Reps,Weight(kg),Duration(s),Distance(m),Incline,Resistance,isWarmup,Note,multiplier";
    const file = readTrackerCsv(
      `${header}\n2025-01-31 18:04:05 +0000,Deadlift,5,100,0,0,0,0,true,go,1\n2025-01-31 18:04:05 +0000,Deadlift,5,140,0,0,0,0,false,,1`,
    );
    expect([file.format.id, file.unit]).toEqual(["fitbod", "kg"]);
    expect(file.sets.map((s) => [s.type, s.weight, s.notes])).toEqual([
      ["warmup", 100, "go"],
      ["normal", 140, ""],
    ]);
    expect(file.sets[0]!.startedAt).toBe(Date.UTC(2025, 0, 31, 18, 4, 5));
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
    const values = { weight: 0, reps: 0, distance: 0, seconds: 0 };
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
    const mapped = planImport(readTrackerCsv(OLD), "kg", [bench], [], { "Odd Press": bench.id });
    expect(mapped.exercises).toHaveLength(2);
    expect(mapped.added[1]!.exercises[0]!.exerciseId).toBe(bench.id);
  });

  it("never adds a workout twice and takes over notes from a fuller export", () => {
    const first = plan(OLD);
    const known = [bench, ...first.exercises];
    const again = planImport(readTrackerCsv(OLD), "kg", known, first.added);
    expect(again).toMatchObject({ added: [], completed: [], unchanged: 2 });
    const fuller = planImport(readTrackerCsv(WITH_NOTES), "kg", known, first.added);
    expect(fuller.added).toEqual([]);
    expect(fuller.completed).toHaveLength(2);
    expect(fuller.completed[0]).toMatchObject({ id: first.added[0]!.id, notes: "day note" });
    expect(fuller.completed[0]!.exercises[0]!.sets[0]!.notes).toBe("set note");
    expect(planImport(readTrackerCsv(WITH_NOTES), "kg", known, fuller.completed).unchanged).toBe(2);
    const shorter = { ...first.added[0]!, exercises: [entry("gone", [set()])] };
    expect(planImport(readTrackerCsv(OLD), "kg", known, [shorter]).unchanged).toBe(1);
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
    const format = FORMATS[id] as Format & Required<Pick<Format, "writer">>;
    const once = planImport(readTrackerCsv(writeTrackerCsv(format, [full, running], names, "kg")), "kg", [bench], []);
    const onceNames = [bench, ...once.exercises];
    expect(content(once.added, onceNames)).toEqual(content([running, full]));
    const text = writeTrackerCsv(format, once.added, (x) => idOf(onceNames, x), "kg");
    const twice = planImport(readTrackerCsv(text), "kg", [bench], []);
    expect(content(twice.added, [bench, ...twice.exercises])).toEqual(content(once.added, onceNames));
    expect(planImport(readTrackerCsv(text), "kg", onceNames, once.added).unchanged).toBe(2);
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
    const strong = FORMATS.strong as Format & Required<Pick<Format, "writer">>;
    const text = writeTrackerCsv(strong, [original], names, "kg");
    const result = planImport(readTrackerCsv(text), "kg", [bench], []);
    expect(result.added[0]!.exercises.map((e) => [e.sets.length, e.restSeconds])).toEqual([
      [2, 120],
      [1, null],
      [1, null],
    ]);
    expect(lossesOf([original], FORMATS.hevy)).toEqual(["restTimes"]);
    // Rest times reach a workout that was stored without them; an exercise done twice stays apart
    const bare = result.added.map((item) => ({
      ...item,
      exercises: item.exercises.map((e) => ({ ...e, restSeconds: null })),
    }));
    const completed = planImport(readTrackerCsv(text), "kg", [bench, ...result.exercises], bare).completed;
    expect(completed[0]!.exercises.map((e) => e.restSeconds)).toEqual([120, null, null]);
  });

  it("creates no exercise for workouts that are already stored", () => {
    const first = plan(OLD);
    const again = planImport(readTrackerCsv(OLD), "kg", [bench], first.added);
    expect([again.exercises, again.unchanged]).toEqual([[], 2]);
  });

  it("says beforehand what gets lost", () => {
    expect(lossesOf([full], FORMATS.strong)).toEqual(["supersets", "sides", "exerciseNotes"]);
    expect(lossesOf([full], FORMATS.hevy)).toEqual(["sides", "setNotes"]);
    expect(lossesOf([full], FORMATS.fitnotes)).toEqual([]);
  });
});
