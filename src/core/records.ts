import { CHARTS, METRICS, RECORD_UNITS, REP_RECORDS } from "../data/insights";
import type { Measurement } from "../data/measurements";
import { repRecordsOf, seriesOf } from "./insights";
import { recordsOf, sessionsOf, type RecordKey, type Session } from "./stats";
import type { Workout } from "./types";

type Unit = (typeof METRICS)[keyof typeof METRICS]["unit"];

export interface RecordRow {
  /** A record key, "bestSession", or "reps" for the heaviest weight of one rep count. */
  kind: RecordKey | "bestSession" | "reps";
  /** Rep count of a "reps" row. */
  reps?: number;
  value: number;
  unit: Unit;
  startedAt: number;
}

/** Every record of an exercise: what the records tab lists and the summary announces. */
export function recordRows(
  sessions: Session[],
  measurement: Measurement,
  /** 2 where the logged weight is per hand; only the session total counts both. */
  factor = 1,
): RecordRow[] {
  const rows: RecordRow[] = recordsOf(sessions, measurement).map(({ key, value, startedAt }) => ({
    kind: key,
    value,
    unit: RECORD_UNITS[key],
    startedAt,
  }));
  const bestSession =
    measurement === "weightReps" ? seriesOf(sessions, "volume", (set) => (set.weight ?? 0) * factor) : [];
  if (bestSession.length > 0) {
    const best = bestSession.reduce((top, point) => (point.value > top.value ? point : top));
    rows.push({ kind: "bestSession", value: best.value, unit: "weight", startedAt: best.time });
  }
  if (REP_RECORDS.includes(measurement)) {
    for (const { reps, weight, startedAt } of repRecordsOf(sessions)) {
      rows.push({ kind: "reps", reps, value: weight, unit: "weight", startedAt });
    }
  }
  return rows;
}

export interface ExerciseSummary {
  exerciseId: string;
  firstTime: boolean;
  /** Records first reached in this workout; empty the first time, when everything would be one. */
  records: RecordRow[];
  /** The main figure of the exercise against the session before; null without a comparable one. */
  change: { unit: Unit; value: number; difference: number; better: boolean } | null;
}

/** What a finished workout achieved, exercise by exercise, against everything logged before it. */
export function summaryOf(
  workout: Workout,
  history: Workout[],
  measurementOf: (exerciseId: string) => Measurement,
  factorOf: (exerciseId: string) => number = () => 1,
): ExerciseSummary[] {
  const upToNow = [...history.filter((item) => item.id !== workout.id && item.startedAt < workout.startedAt), workout];
  return [...new Set(workout.exercises.map((entry) => entry.exerciseId))].map((exerciseId) => {
    const measurement = measurementOf(exerciseId);
    const sessions = sessionsOf(upToNow, exerciseId);
    const [current, previous] = sessions;
    const metric = CHARTS[measurement][0]!;
    const value = seriesOf([current!], metric)[0]?.value;
    const before = previous && seriesOf([previous], metric)[0]?.value;
    const { unit, combine } = METRICS[metric];
    return {
      exerciseId,
      firstTime: !previous,
      records: previous
        ? recordRows(sessions, measurement, factorOf(exerciseId)).filter((row) => row.startedAt === workout.startedAt)
        : [],
      change:
        value === undefined || before === undefined
          ? null
          : {
              unit,
              value,
              difference: value - before,
              better: combine === "min" ? value < before : value > before,
            },
    };
  });
}

/** An exercise counts once, however many kinds of record its sets broke. */
export const exercisesWithRecords = (summary: ExerciseSummary[]): number =>
  summary.filter((item) => item.records.length > 0).length;

/** How many exercises of each workout set a record, by the rules of the summary, in one pass over the history. */
export function recordCounts(
  workouts: Workout[],
  measurementOf: (exerciseId: string) => Measurement,
  factorOf: (exerciseId: string) => number = () => 1,
): Map<string, number> {
  const best = new Map<string, Map<string, number>>();
  const counts = new Map<string, number>();
  for (const workout of [...workouts].sort((first, second) => first.startedAt - second.startedAt)) {
    let count = 0;
    for (const exerciseId of new Set(workout.exercises.map((entry) => entry.exerciseId))) {
      const sessions = sessionsOf([workout], exerciseId);
      if (sessions.length === 0) {
        continue;
      }
      // The first time everything would be a record, so nothing counts
      const known = best.get(exerciseId);
      const reached = known ?? new Map<string, number>();
      let broken = false;
      for (const row of recordRows(sessions, measurementOf(exerciseId), factorOf(exerciseId))) {
        const key = `${row.kind}${row.reps ?? ""}`;
        if (row.value > (reached.get(key) ?? 0)) {
          reached.set(key, row.value);
          broken = known !== undefined;
        }
      }
      count += broken ? 1 : 0;
      best.set(exerciseId, reached);
    }
    counts.set(workout.id, count);
  }
  return counts;
}
