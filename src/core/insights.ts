import { weekdayOf } from "./calendar";
import { trainedMs } from "./pauses";
import { MUSCLES } from "../data/muscles";
import {
  RECOVERY,
  CHART_RANGES,
  EFFORT_RPE,
  HEAT_LEVELS,
  METRICS,
  REP_RECORD_LIMIT,
  SECONDARY_SHARE,
  STUCK_MIN_SESSIONS,
  STUCK_WINDOW_DAYS,
  type ChartRange,
  type HeatLevel,
  type MetricKey,
  BALANCES,
  MUSCLE_GROUPS,
  type MuscleGroup,
} from "../data/insights";
import type { Muscle, MuscleUsage } from "../data/muscles";
import { trendOf, type TrendMethod } from "./trend";
import {
  countsForRecords,
  estimate1RM,
  recordsOf,
  sessionsOf,
  workoutVolume,
  type PersonalRecord,
  type Session,
} from "./stats";
import type { Measurement } from "../data/measurements";
import type { Exercise, SetEntry, Workout, WorkoutExercise } from "./types";

const DAY_MS = 86_400_000;

export interface Point {
  time: number;
  value: number;
}

export interface RepRecord {
  reps: number;
  weight: number;
  startedAt: number;
}

const working = (sets: SetEntry[]): SetEntry[] => sets.filter((set) => set.type !== "warmup");

function setValue(set: SetEntry, value: (typeof METRICS)[MetricKey]["value"], moved: number): number | null {
  if (value === "estimated1RM") {
    return estimate1RM(set.weight ?? 0, set.reps ?? 0) || null;
  }
  if (value === "rpe") {
    return set.rpe;
  }
  if (value === "effort1RM") {
    // Reps left in reserve count as done
    const [lowest, highest] = EFFORT_RPE;
    const usable = set.rpe !== null && set.rpe >= lowest && set.rpe <= highest;
    return usable && moved > 0 && set.reps ? estimate1RM(moved, set.reps + highest - set.rpe!) : null;
  }
  if (value === "setVolume") {
    return moved * (set.reps ?? 0) || null;
  }
  if (value === "pace") {
    // Seconds per kilometre
    return set.distance && set.seconds ? set.seconds / (set.distance / 1000) : null;
  }
  return set[value] || null;
}

/** One point per session that has the value, oldest first. Warm-ups never count. */
export function seriesOf(
  sessions: Session[],
  metric: MetricKey,
  /** The weight a set moved, when that is more than what was logged. */
  movedOf: (set: SetEntry, startedAt: number) => number = (set) => set.weight ?? 0,
): Point[] {
  const { value, combine } = METRICS[metric];
  return sessions
    .flatMap((session) => {
      const values = session.sets
        .filter(countsForRecords)
        .flatMap((set) => setValue(set, value, movedOf(set, session.startedAt)) ?? []);
      if (values.length === 0) {
        return [];
      }
      const total = () => values.reduce((sum, next) => sum + next, 0);
      const combined =
        combine === "sum" ? total() : combine === "mean" ? total() / values.length : Math[combine](...values);
      return [{ time: session.startedAt, value: combined }];
    })
    .sort((first, second) => first.time - second.time);
}

export function withinRange(points: Point[], range: ChartRange, now: number): Point[] {
  const days = CHART_RANGES[range];
  return days === null ? points : points.filter((point) => point.time >= now - days * DAY_MS);
}

export interface FittedTrend {
  /** Fitted value at every point. */
  values: number[];
  perDay: number;
}

/** Trend over the points in real time. Everything charted is an amount, so the line stops at zero. */
export function fitTrend(points: Point[], method: TrendMethod): FittedTrend | null {
  const days = points.map((point) => point.time / DAY_MS);
  const line = trendOf(
    points.map((point, index) => ({ x: days[index]!, y: point.value })),
    method,
  );
  return line && { perDay: line.slope, values: days.map((day) => Math.max(0, line.slope * day + line.intercept)) };
}

/** Heaviest working set for every rep count, with the first day it was lifted. */
export function repRecordsOf(sessions: Session[]): RepRecord[] {
  const best = new Map<number, RepRecord>();
  for (const session of [...sessions].sort((first, second) => first.startedAt - second.startedAt)) {
    for (const { reps, weight } of session.sets.filter(countsForRecords)) {
      if (reps && weight && reps <= REP_RECORD_LIMIT && weight > (best.get(reps)?.weight ?? 0)) {
        best.set(reps, { reps, weight, startedAt: session.startedAt });
      }
    }
  }
  return [...best.values()].sort((first, second) => first.reps - second.reps);
}

export interface Week {
  /** Monday, local midnight. */
  start: number;
  workouts: number;
  sets: number;
  volume: number;
  /** Training time. */
  seconds: number;
}

export function mondayOf(time: number, weeksBack: number): number {
  const day = new Date(time);
  day.setHours(0, 0, 0, 0);
  // Calendar arithmetic, so a clock change does not move a week's start
  day.setDate(day.getDate() - weekdayOf(time) - weeksBack * 7);
  return day.getTime();
}

/** How long a finished workout took, without its pauses. */
export const secondsOf = (workout: Workout): number =>
  workout.endedAt === null ? 0 : trainedMs(workout, workout.endedAt) / 1000;

/** Number of calendar weeks from the first workout up to now, at least the current one. */
export function weeksSpanned(workouts: Workout[], now: number): number {
  const first = mondayOf(Math.min(now, ...workouts.map((workout) => workout.startedAt)), 0);
  // Rounded, because a week with a clock change is an hour longer or shorter
  return Math.round((mondayOf(now, 0) - first) / (7 * DAY_MS)) + 1;
}

/** The last `count` calendar weeks up to now, oldest first, empty weeks included. */
export function weeksOf(
  workouts: Workout[],
  measurementOf: (exerciseId: string) => Measurement,
  count: number,
  now: number,
  bodyKgAt: (time: number) => number = () => 0,
  factorOf?: (exerciseId: string) => number,
): Week[] {
  const weeks = Array.from({ length: count }, (_, index) => ({
    start: mondayOf(now, count - 1 - index),
    workouts: 0,
    sets: 0,
    volume: 0,
    seconds: 0,
  }));
  const byStart = new Map(weeks.map((week) => [week.start, week]));
  for (const workout of workouts) {
    const week = byStart.get(mondayOf(workout.startedAt, 0));
    if (week) {
      week.workouts++;
      week.sets += workout.exercises.reduce((total, entry) => total + working(entry.sets).length, 0);
      week.volume += workoutVolume(workout, measurementOf, bodyKgAt(workout.startedAt), factorOf);
      week.seconds += secondsOf(workout);
    }
  }
  return weeks;
}

export interface Streak {
  /** Workouts of the running week. */
  done: number;
  /** Weeks in a row that met the goal; the running week joins as soon as it does and never breaks it. */
  weeks: number;
}

/**
 * Derived from the history alone, so a changed goal applies to past weeks too.
 * @param isSkipped weeks by their Monday that may miss the goal: they do not count, but do not end the streak
 */
export function streakOf(
  workouts: Workout[],
  goal: number,
  now: number,
  isSkipped: (monday: number) => boolean = () => false,
): Streak {
  const counts = new Map<number, number>();
  for (const workout of workouts) {
    const week = mondayOf(workout.startedAt, 0);
    counts.set(week, (counts.get(week) ?? 0) + 1);
  }
  const met = (weeksBack: number) => (counts.get(mondayOf(now, weeksBack)) ?? 0) >= goal;
  let past = 0;
  for (let back = 1; goal > 0 && (met(back) || isSkipped(mondayOf(now, back))); back++) {
    past += met(back) ? 1 : 0;
  }
  return { done: counts.get(mondayOf(now, 0)) ?? 0, weeks: past + (goal > 0 && met(0) ? 1 : 0) };
}

export interface MuscleSets {
  muscle: Muscle;
  sets: number;
}

/** Working sets of one muscle in each of the last `count` calendar weeks, assisting work counted in part. */
export function muscleWeeksOf(
  workouts: Workout[],
  usageOf: (exerciseId: string) => MuscleUsage | undefined,
  muscle: Muscle,
  count: number,
  now: number,
): Point[] {
  return Array.from({ length: count }, (_, index) => {
    const time = mondayOf(now, count - 1 - index);
    const inWeek = workouts.filter((workout) => mondayOf(workout.startedAt, 0) === time);
    return { time, value: muscleSetsOf(inWeek, usageOf, time).find((item) => item.muscle === muscle)?.sets ?? 0 };
  });
}

/** Working sets per muscle since a moment, most trained first. */
export function muscleSetsOf(
  workouts: Workout[],
  usageOf: (exerciseId: string) => MuscleUsage | undefined,
  since: number,
): MuscleSets[] {
  const totals = new Map<Muscle, number>();
  const add = (muscles: Muscle[], sets: number) =>
    muscles.forEach((muscle) => totals.set(muscle, (totals.get(muscle) ?? 0) + sets));
  for (const workout of workouts.filter((item) => item.startedAt >= since)) {
    for (const entry of workout.exercises) {
      const usage = usageOf(entry.exerciseId);
      const sets = working(entry.sets).length;
      if (usage && sets > 0) {
        add(usage.primary, sets);
        add(usage.secondary, sets * SECONDARY_SHARE);
      }
    }
  }
  return [...totals].map(([muscle, sets]) => ({ muscle, sets })).sort((first, second) => second.sets - first.sets);
}

export interface Balance {
  pair: [MuscleGroup, MuscleGroup];
  sets: [number, number];
  /** Share of the first group, 0 to 1. */
  share: number;
  /** The group that gets too few sets, or null while the pair is balanced. */
  lacking: MuscleGroup | null;
}

/** Compares muscle groups; a pair without any set is left out. */
export function balancesOf(muscles: MuscleSets[]): Balance[] {
  const setsOf = (group: MuscleGroup) =>
    muscles
      .filter(({ muscle }) => (MUSCLE_GROUPS[group] as Muscle[]).includes(muscle))
      .reduce((total, { sets }) => total + sets, 0);
  return BALANCES.flatMap(({ pair, balanced: [low, high] }) => {
    const sets: [number, number] = [setsOf(pair[0]), setsOf(pair[1])];
    if (sets[0] + sets[1] === 0) {
      return [];
    }
    const ratio = sets[0] / sets[1];
    const lacking = ratio < low ? pair[0] : ratio > high ? pair[1] : null;
    return [{ pair, sets, share: sets[0] / (sets[0] + sets[1]), lacking }];
  });
}

/** Working sets per muscle of one workout or template, ticked or not. */
export const coveredMuscles = (
  plan: { exercises: WorkoutExercise[] },
  usageOf: (exerciseId: string) => MuscleUsage | undefined,
): MuscleSets[] => muscleSetsOf([{ id: "", name: "", notes: "", startedAt: 0, endedAt: null, ...plan }], usageOf, 0);

/**
 * Shade per trained muscle, relative to the most trained one. Muscles without sets are left out,
 * so they stay unpainted.
 */
export function heatOf(muscles: MuscleSets[]): Partial<Record<Muscle, HeatLevel>> {
  const max = Math.max(...muscles.map(({ sets }) => sets), 0);
  return Object.fromEntries(
    muscles
      .filter(({ sets }) => sets > 0)
      .map(({ muscle, sets }) => [muscle, HEAT_LEVELS[Math.ceil((sets / max) * HEAT_LEVELS.length) - 1]]),
  );
}

export interface ExerciseBest {
  exercise: Exercise;
  record: PersonalRecord;
}

/** The record that says most about each trained exercise: the estimated 1RM where there is one. */
export function bestLiftsOf(workouts: Workout[], exercises: Exercise[]): ExerciseBest[] {
  const trained = new Set(workouts.flatMap((workout) => workout.exercises.map((entry) => entry.exerciseId)));
  return exercises
    .filter((exercise) => trained.has(exercise.id))
    .flatMap((exercise) => {
      const records = recordsOf(sessionsOf(workouts, exercise.id), exercise.measurement);
      const record = records.find((item) => item.key === "best1RM") ?? records[0];
      return record ? [{ exercise, record }] : [];
    });
}

export interface StuckLift {
  exercise: Exercise;
  /** Change of the estimated 1RM per day, zero or negative. */
  perDay: number;
  /** When the best estimate was first reached. */
  bestAt: number;
}

/** Weighted lifts whose estimated 1RM no longer rises, steepest decline first. */
export function stuckLiftsOf(workouts: Workout[], exercises: Exercise[], now: number): StuckLift[] {
  return bestLiftsOf(workouts, exercises)
    .filter(({ record }) => record.key === "best1RM")
    .flatMap(({ exercise, record }) => {
      const recent = seriesOf(sessionsOf(workouts, exercise.id), "best1RM").filter(
        (point) => point.time >= now - STUCK_WINDOW_DAYS * DAY_MS,
      );
      const trend = recent.length >= STUCK_MIN_SESSIONS ? fitTrend(recent, "theil-sen") : null;
      return trend && trend.perDay <= 0 ? [{ exercise, perDay: trend.perDay, bestAt: record.startedAt }] : [];
    })
    .sort((first, second) => first.perDay - second.perDay);
}

export interface MuscleRecovery {
  muscle: Muscle;
  /** 0 is just trained hard, 1 is rested. */
  recovered: number;
}

/** An estimate from the working sets, their effort and the time since; the most tired muscle first. */
export function recoveryOf(
  workouts: Workout[],
  usageOf: (exerciseId: string) => MuscleUsage | undefined,
  now: number,
): MuscleRecovery[] {
  const fatigue = new Map<Muscle, number>();
  for (const workout of workouts) {
    const hoursAgo = (now - (workout.endedAt ?? workout.startedAt)) / 3_600_000;
    for (const entry of workout.exercises) {
      const usage = usageOf(entry.exerciseId);
      if (!usage) {
        continue;
      }
      const load = working(entry.sets).reduce(
        (total, set) => total + RECOVERY.effort.find((rule) => (set.rpe ?? 8) >= rule.from)!.factor,
        0,
      );
      for (const [muscles, share] of [
        [usage.primary, 1],
        [usage.secondary, SECONDARY_SHARE],
      ] as const) {
        for (const muscle of muscles) {
          const left = 1 - Math.max(0, hoursAgo) / (RECOVERY.slowHours[muscle] ?? RECOVERY.hours);
          if (left > 0) {
            fatigue.set(muscle, (fatigue.get(muscle) ?? 0) + load * share * left);
          }
        }
      }
    }
  }
  return MUSCLES.map((muscle) => ({
    muscle,
    recovered: 1 - Math.min(1, (fatigue.get(muscle) ?? 0) / RECOVERY.fullFatigueSets),
  })).sort((first, second) => first.recovered - second.recovered);
}
