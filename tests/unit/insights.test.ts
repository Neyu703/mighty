import { describe, expect, it } from "vitest";
import { nearestIndex, niceScale } from "../../src/core/chartScale";
import {
  bestLiftsOf,
  fitTrend,
  heatOf,
  muscleSetsOf,
  muscleWeeksOf,
  repRecordsOf,
  seriesOf,
  stuckLiftsOf,
  weeksOf,
  weeksSpanned,
  withinRange,
} from "../../src/core/insights";
import { sessionsOf } from "../../src/core/stats";
import { bench, entry, set, workout } from "./data";

const DAY = 86_400_000;
// A Wednesday at noon, local time
const NOW = new Date(2026, 2, 11, 12).getTime();

const history = [
  workout("old", NOW - 400 * DAY, [entry("bench", [set({ weight: 60, reps: 5, done: true })])]),
  workout("new", NOW, [
    entry("bench", [
      set({ type: "warmup", weight: 200, reps: 1 }),
      set({ weight: 80, reps: 5, done: true }),
      set({ weight: 70, reps: 10 }),
      set({ weight: 90, reps: 20 }),
    ]),
  ]),
  workout("warmupOnly", NOW - DAY, [entry("bench", [set({ type: "warmup", weight: 20, reps: 10 })])]),
];
const sessions = sessionsOf(history, "bench");

describe("series", () => {
  it("takes one value per session, oldest first, without warm-ups", () => {
    expect(seriesOf(sessions, "topWeight")).toEqual([
      { time: NOW - 400 * DAY, value: 60 },
      { time: NOW, value: 90 },
    ]);
    expect(seriesOf(sessions, "volume").at(-1)?.value).toBe(80 * 5 + 70 * 10 + 90 * 20);
    expect(seriesOf(sessions, "best1RM")[0]?.value).toBeCloseTo(70);
  });

  it("handles lower-is-better, time and pace", () => {
    const cardio = sessionsOf(
      [
        workout("run", NOW, [
          entry("run", [set({ distance: 2000, seconds: 600 }), set({ distance: 1000, seconds: 240 }), set()]),
        ]),
      ],
      "run",
    );
    expect(seriesOf(cardio, "bestPace")).toEqual([{ time: NOW, value: 240 }]);
    expect(seriesOf(cardio, "totalDistance")[0]?.value).toBe(3000);
    expect(seriesOf(cardio, "leastAssist")).toEqual([]);
    expect(seriesOf(cardio, "volume")).toEqual([]);
    expect(seriesOf(cardio, "best1RM")).toEqual([]);
    expect(seriesOf(sessions, "leastAssist")[0]?.value).toBe(60);
  });

  it("limits to a time span", () => {
    const points = seriesOf(sessions, "topWeight");
    expect(withinRange(points, "year", NOW)).toHaveLength(1);
    expect(withinRange(points, "all", NOW)).toHaveLength(2);
  });
});

describe("rep records", () => {
  it("keeps the heaviest working set per rep count with its first day", () => {
    const again = sessionsOf(
      [...history, workout("later", NOW + DAY, [entry("bench", [set({ weight: 80, reps: 5 })])])],
      "bench",
    );
    expect(repRecordsOf(again)).toEqual([
      { reps: 5, weight: 80, startedAt: NOW },
      { reps: 10, weight: 70, startedAt: NOW },
    ]);
  });
});

describe("overview", () => {
  it("fills calendar weeks starting Monday", () => {
    const weeks = weeksOf(history, () => "weightReps", 2, NOW);
    expect(weeks.map((week) => week.start)).toEqual([new Date(2026, 2, 2).getTime(), new Date(2026, 2, 9).getTime()]);
    expect(weeks[0]).toMatchObject({ workouts: 0, sets: 0, volume: 0 });
    expect(weeks[1]).toMatchObject({ workouts: 2, sets: 3 });
    expect(weeks[1]!.volume).toBeGreaterThan(0);
  });

  it("counts sets per muscle, assisting ones half", () => {
    const usage = (id: string) => (id === "bench" ? bench : undefined);
    const extra = workout("x", NOW, [entry("unknown", [set()]), entry("bench", [set({ type: "warmup" })])]);
    expect(muscleSetsOf([...history, extra], usage, NOW - 7 * DAY)).toEqual([
      { muscle: "chest", sets: 3 },
      { muscle: "triceps", sets: 1.5 },
    ]);
    expect(muscleSetsOf(history, usage, NOW - 500 * DAY)[0]?.sets).toBe(4);
  });
});

describe("heat map", () => {
  it("shades muscles in four steps relative to the most trained one", () => {
    expect(
      heatOf([
        { muscle: "chest", sets: 20 },
        { muscle: "lats", sets: 15 },
        { muscle: "quads", sets: 10.5 },
        { muscle: "biceps", sets: 0.5 },
        { muscle: "abs", sets: 0 },
      ]),
    ).toEqual({ chest: 4, lats: 3, quads: 3, biceps: 1 });
  });

  it("paints nothing without sets", () => {
    expect(heatOf([])).toEqual({});
  });
});

describe("chart scale", () => {
  it("rounds to readable ticks around the values", () => {
    expect(niceScale([62.5, 80, 97.5]).ticks).toEqual([60, 80, 100]);
    expect(niceScale([3, 11], { zero: true }).ticks).toEqual([0, 5, 10, 15]);
    for (const values of [[1, 2], [0, 0], [100], [0.2, 0.9], [990, 1010], [7, 43], []]) {
      const scale = niceScale(values);
      expect(scale.ticks.length).toBeLessThanOrEqual(4);
      expect(scale.min).toBeLessThanOrEqual(Math.min(...values, scale.min));
      expect(scale.max).toBeGreaterThanOrEqual(Math.max(...values, scale.min));
      expect(scale.max).toBeGreaterThan(scale.min);
    }
    expect(niceScale([0, 0], { zero: true }).min).toBe(0);
    expect(niceScale([9, 31]).ticks).toEqual([0, 20, 40]);
  });

  it("takes its steps in the shown unit", () => {
    const pound = 0.45359237;
    const lb = niceScale([140 * pound, 176 * pound, 200 * pound], { unitSize: pound });
    expect(lb.ticks.map((tick) => Number((tick / pound).toFixed(6)))).toEqual([140, 160, 180, 200]);
    const inches = niceScale([76.2, 101.6], { unitSize: 2.54 });
    expect(inches.ticks.map((tick) => Number((tick / 2.54).toFixed(6)))).toEqual([30, 35, 40]);
    expect([lb.min, lb.max]).toEqual([lb.ticks[0], lb.ticks.at(-1)]);
  });

  it("finds the closest position", () => {
    expect(nearestIndex([0, 10, 20], 14)).toBe(1);
    expect(nearestIndex([0, 10, 20], 99)).toBe(2);
    expect(nearestIndex([], 5)).toBe(0);
  });
});

describe("fitted trend", () => {
  it("states the change per day and never drops below zero", () => {
    const points = [9, 5, 1, 0, 0].map((value, index) => ({ time: NOW + index * DAY, value }));
    const trend = fitTrend(points, "least-squares")!;
    expect(trend.perDay).toBeCloseTo(-2.3);
    expect(trend.values[0]).toBeCloseTo(7.6);
    expect(trend.values.at(-1)).toBe(0);
    expect(fitTrend(points.slice(0, 1), "theil-sen")).toBeNull();
  });
});

describe("best lifts", () => {
  it("lists one telling record per trained exercise", () => {
    const run = { ...bench, id: "run", measurement: "distanceDuration" as const };
    const idle = { ...bench, id: "idle" };
    const data = [...history, workout("run", NOW, [entry("run", [set({ distance: 3000 })])])];
    const lifts = bestLiftsOf(data, [bench, run, idle]);
    expect(lifts.map((lift) => [lift.exercise.id, lift.record.key])).toEqual([
      ["bench", "best1RM"],
      ["run", "maxDistance"],
    ]);
    const empty = workout("empty", NOW, [entry("bench", [set()])]);
    expect(bestLiftsOf([empty], [bench])).toEqual([]);
  });
});

describe("stuck lifts", () => {
  const weekly = (id: string, weights: number[]) =>
    weights.map((weight, week) =>
      workout(`${id}${week}`, NOW - (weights.length - 1 - week) * 7 * DAY, [entry(id, [set({ weight, reps: 5 })])]),
    );
  const row = { ...bench, id: "row" };
  const squat = { ...bench, id: "squat" };
  const press = { ...bench, id: "press" };

  it("lists flat and falling lifts, steepest first", () => {
    const data = [
      ...weekly("bench", [100, 100, 100, 100, 100]),
      ...weekly("row", [100, 98, 96, 94, 92]),
      ...weekly("squat", [100, 105, 110, 115, 120]),
      ...weekly("press", [50, 50, 50]),
    ];
    const stuck = stuckLiftsOf(data, [bench, row, squat, press], NOW);
    expect(stuck.map((lift) => lift.exercise.id)).toEqual(["row", "bench"]);
    expect(stuck[1]).toMatchObject({ perDay: 0, bestAt: NOW - 28 * DAY });
  });

  it("ignores old sessions", () => {
    expect(stuckLiftsOf(weekly("bench", [100, 100, 100, 100]), [bench], NOW + 80 * DAY)).toEqual([]);
  });
});

describe("totals over all time", () => {
  it("spans the weeks from the first workout", () => {
    expect(weeksSpanned([], NOW)).toBe(1);
    expect(weeksSpanned([workout("a", NOW - 21 * DAY, [])], NOW)).toBe(4);
  });

  it("adds up training time, ignoring running workouts", () => {
    const running = { ...workout("b", NOW, []), endedAt: null };
    expect(weeksOf([workout("a", NOW, []), running], () => "reps", 1, NOW)[0]?.seconds).toBe(60);
  });
});

describe("weekly sets of a muscle", () => {
  it("counts every week, assisting work half and empty weeks as zero", () => {
    const usage = (id: string) => (id === "bench" ? bench : undefined);
    expect(muscleWeeksOf(history, usage, "triceps", 3, NOW).map((week) => week.value)).toEqual([0, 0, 1.5]);
    expect(muscleWeeksOf(history, usage, "calves", 1, NOW)[0]?.value).toBe(0);
  });
});
