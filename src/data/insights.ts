import type { RecordKey } from "../core/stats";
import type { Measurement, SetField } from "./measurements";
import type { Muscle } from "./muscles";

/**
 * One number per workout of an exercise, drawn as a chart. A new chart is a line here, a line in
 * `CHARTS` below and a label in the messages.
 */
interface MetricRule {
  /** What one set contributes; sets without it are skipped. */
  value: "estimated1RM" | "effort1RM" | "setVolume" | "pace" | "rpe" | SetField;
  /** How the sets of one workout become one number. */
  combine: "max" | "min" | "sum" | "mean";
  /** How the number is written. */
  unit: "weight" | "count" | "clock" | "distance" | "pace";
}

export const METRICS = {
  best1RM: { value: "estimated1RM", combine: "max", unit: "weight" },
  topWeight: { value: "weight", combine: "max", unit: "weight" },
  leastAssist: { value: "weight", combine: "min", unit: "weight" },
  volume: { value: "setVolume", combine: "sum", unit: "weight" },
  bestReps: { value: "reps", combine: "max", unit: "count" },
  totalReps: { value: "reps", combine: "sum", unit: "count" },
  longestTime: { value: "seconds", combine: "max", unit: "clock" },
  totalTime: { value: "seconds", combine: "sum", unit: "clock" },
  totalDistance: { value: "distance", combine: "sum", unit: "distance" },
  bestPace: { value: "pace", combine: "min", unit: "pace" },
  effort1RM: { value: "effort1RM", combine: "max", unit: "weight" },
  averageRpe: { value: "rpe", combine: "mean", unit: "count" },
} satisfies Record<string, MetricRule>;

export type MetricKey = keyof typeof METRICS;

/** How each personal record is written. */
export const RECORD_UNITS: Record<RecordKey, (typeof METRICS)[MetricKey]["unit"]> = {
  maxWeight: "weight",
  best1RM: "weight",
  bestSetVolume: "weight",
  maxReps: "count",
  maxDistance: "distance",
  longestTime: "clock",
};

/** What makes sense as a multiple of the body weight, for lifts logged as weight and reps. */
export const PER_BODY: ReadonlySet<MetricKey | RecordKey> = new Set(["best1RM", "topWeight", "effort1RM", "maxWeight"]);

/** Charts offered per way of tracking, the first one selected. */
export const CHARTS: Record<Measurement, MetricKey[]> = {
  weightReps: ["best1RM", "topWeight", "volume", "totalReps"],
  weightedBodyweight: ["topWeight", "bestReps", "totalReps", "volume"],
  assisted: ["leastAssist", "bestReps", "totalReps"],
  reps: ["bestReps", "totalReps"],
  duration: ["longestTime", "totalTime"],
  weightDuration: ["topWeight", "longestTime", "totalTime"],
  distanceDuration: ["totalDistance", "totalTime", "bestPace"],
};

/** RPE from which on the reps left in reserve count towards the estimated maximum. */
export const EFFORT_RPE: [number, number] = [6, 10];

/** Ways of tracking where "heaviest weight for n reps" means something. */
export const REP_RECORDS: Measurement[] = ["weightReps", "weightedBodyweight"];
export const REP_RECORD_LIMIT = 12;

/** Time spans of the exercise charts in days; null is everything. */
export const CHART_RANGES = { quarter: 91, year: 365, all: null } as const;
export type ChartRange = keyof typeof CHART_RANGES;

/** Time spans of the overview in weeks. */
export const OVERVIEW_WEEKS = { month: 4, quarter: 12, year: 52, all: null } as const;
export type OverviewRange = keyof typeof OVERVIEW_WEEKS;

export const WEEK_METRICS = ["workouts", "seconds", "sets", "volume"] as const;
export type WeekMetric = (typeof WEEK_METRICS)[number];

/** Share of a set that counts for a muscle that only assists. */
export const SECONDARY_SHARE = 0.5;

/** Shades of the muscle heat map, from the least to the most trained. */
export const HEAT_LEVELS = [1, 2, 3, 4] as const;
export type HeatLevel = (typeof HEAT_LEVELS)[number];

/** Mean length of a month, to state a trend per month. */
export const DAYS_PER_MONTH = 30.44;

/** A lift counts as stuck when these many sessions in the window show no rising estimate. */
export const STUCK_WINDOW_DAYS = 56;
export const STUCK_MIN_SESSIONS = 4;

/** Time spans of the weekly sets of one muscle. */
export const MUSCLE_WEEKS = [12, 26, 52] as const;
/** Recommended working sets per muscle and week. */
export const WEEKLY_SET_TARGET: [number, number] = [10, 20];

/**
 * The rules of the recovery estimate. A set tires its muscle and the fatigue fades evenly over the
 * muscle's recovery time; this many fresh sets count as completely tired.
 */
export const RECOVERY = {
  fullFatigueSets: 6,
  hours: 48,
  /** Muscles that usually take longer. */
  slowHours: { quads: 72, hamstrings: 72, glutes: 72, lowerBack: 72, chest: 60, lats: 60 } as Partial<
    Record<Muscle, number>
  >,
  /** By the logged RPE, first match wins; a set without RPE counts as one. */
  effort: [
    { from: 9, factor: 1.25 },
    { from: 7.5, factor: 1 },
    { from: 0, factor: 0.75 },
  ],
};

/** Muscle groups that are compared with each other. */
export const MUSCLE_GROUPS = {
  push: ["chest", "shoulders", "triceps"],
  pull: ["lats", "upperBack", "traps", "biceps", "forearms"],
  upper: ["chest", "shoulders", "triceps", "lats", "upperBack", "traps", "biceps", "forearms"],
  lower: ["quads", "hamstrings", "glutes", "adductors", "abductors", "calves"],
} satisfies Record<string, Muscle[]>;

export type MuscleGroup = keyof typeof MUSCLE_GROUPS;

/** Pairs shown, with the range of sets of the first per set of the second that counts as balanced. */
export const BALANCES: { pair: [MuscleGroup, MuscleGroup]; balanced: [number, number] }[] = [
  { pair: ["push", "pull"], balanced: [0.75, 1.33] },
  // The upper body has more muscles to train, so it may get more sets
  { pair: ["upper", "lower"], balanced: [1, 2.5] },
];
