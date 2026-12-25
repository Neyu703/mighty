/** Rules of the plan generator: what a goal asks for, how a week is split and which exercises come first. */
import type { Equipment, Muscle } from "./muscles";

export const GOALS = ["muscle", "strength", "endurance"] as const;
export type TrainingGoal = (typeof GOALS)[number];

export const DAYS_PER_WEEK = [2, 3, 4, 5, 6] as const;
export type DaysPerWeek = (typeof DAYS_PER_WEEK)[number];

export interface GoalRule {
  reps: number;
  /** Used instead of reps for timed exercises. */
  seconds: number;
  restSeconds: number;
  weeks: number;
  /** Fewest and most sets of one exercise. */
  sets: [number, number];
}

export const GOAL_RULES: Record<TrainingGoal, GoalRule> = {
  muscle: { reps: 10, seconds: 45, restSeconds: 120, weeks: 8, sets: [2, 4] },
  strength: { reps: 5, seconds: 30, restSeconds: 180, weeks: 6, sets: [3, 5] },
  endurance: { reps: 15, seconds: 60, restSeconds: 60, weeks: 6, sets: [2, 3] },
};

export const GENERATOR_EQUIPMENT: Equipment[] = [
  "barbell",
  "dumbbell",
  "machine",
  "cable",
  "bodyweight",
  "kettlebell",
  "smith",
  "ezBar",
  "plate",
];

/** What a usual gym has. */
export const DEFAULT_EQUIPMENT: Equipment[] = ["barbell", "dumbbell", "machine", "cable", "bodyweight"];

/** The muscles a split asks for; each has a pool. */
export type PlanMuscle = Extract<
  Muscle,
  | "chest"
  | "shoulders"
  | "triceps"
  | "biceps"
  | "lats"
  | "upperBack"
  | "quads"
  | "hamstrings"
  | "glutes"
  | "calves"
  | "abs"
>;

export interface Day {
  name: string;
  /** One exercise per entry, in training order. */
  muscles: PlanMuscle[];
}

const fullBody: Day[] = [
  { name: "Full body A", muscles: ["quads", "chest", "upperBack", "shoulders", "abs"] },
  { name: "Full body B", muscles: ["hamstrings", "shoulders", "lats", "glutes", "biceps"] },
  { name: "Full body C", muscles: ["quads", "chest", "lats", "hamstrings", "triceps", "calves"] },
];
const upperA: Day = { name: "Upper A", muscles: ["chest", "upperBack", "shoulders", "lats", "triceps", "biceps"] };
const upperB: Day = { name: "Upper B", muscles: ["chest", "lats", "shoulders", "upperBack", "biceps", "triceps"] };
const lowerA: Day = { name: "Lower A", muscles: ["quads", "hamstrings", "glutes", "calves", "abs"] };
const lowerB: Day = { name: "Lower B", muscles: ["hamstrings", "quads", "glutes", "calves", "abs"] };
const push: Day = { name: "Push", muscles: ["chest", "shoulders", "chest", "shoulders", "triceps"] };
const pull: Day = { name: "Pull", muscles: ["lats", "upperBack", "lats", "biceps", "biceps"] };
const legs: Day = { name: "Legs", muscles: ["quads", "hamstrings", "glutes", "quads", "calves", "abs"] };

const again = (day: Day, suffix: string): Day => ({ ...day, name: `${day.name} ${suffix}` });

export const SPLITS: Record<DaysPerWeek, Day[]> = {
  2: fullBody.slice(0, 2),
  3: fullBody,
  4: [upperA, lowerA, upperB, lowerB],
  5: [upperA, lowerA, push, pull, legs],
  6: [again(push, "A"), again(pull, "A"), again(legs, "A"), again(push, "B"), again(pull, "B"), again(legs, "B")],
};

/** Catalogue ids per muscle, best first; only those the chosen equipment allows are used. */
export const POOLS: Record<PlanMuscle, string[]> = {
  chest: [
    "bench-press-barbell",
    "incline-bench-press-dumbbell",
    "bench-press-dumbbell",
    "chest-press-machine",
    "cable-crossover",
    "push-up",
    "incline-bench-press-barbell",
    "pec-deck-machine",
    "bench-press-smith-machine",
    "chest-dip",
    "incline-push-up",
  ],
  shoulders: [
    "overhead-press-barbell",
    "lateral-raise-dumbbell",
    "overhead-press-dumbbell",
    "lateral-raise-cable",
    "shoulder-press-machine",
    "face-pull-cable",
    "reverse-fly-dumbbell",
    "overhead-press-smith-machine",
    "shoulder-press-plate-loaded",
    "front-raise-plate",
  ],
  triceps: [
    "triceps-pushdown-cable-rope",
    "skullcrusher-barbell",
    "triceps-extension-dumbbell",
    "triceps-extension-machine",
    "triceps-dip",
    "diamond-push-up",
    "bench-dip",
  ],
  biceps: [
    "bicep-curl-barbell",
    "incline-curl-dumbbell",
    "hammer-curl-dumbbell",
    "bicep-curl-cable",
    "ez-bar-curl",
    "preacher-curl-machine",
    "bicep-curl-dumbbell",
  ],
  lats: [
    "lat-pulldown-cable",
    "pull-up",
    "lat-pulldown-close-grip-cable",
    "lat-pulldown-machine",
    "pullover-dumbbell",
    "straight-arm-pulldown-cable",
    "chin-up",
    "neutral-grip-pull-up",
  ],
  upperBack: [
    "bent-over-row-barbell",
    "seated-row-cable",
    "one-arm-row-dumbbell",
    "seated-row-machine",
    "chest-supported-row-dumbbell",
    "t-bar-row",
    "inverted-row",
  ],
  quads: [
    "squat-barbell",
    "leg-press",
    "bulgarian-split-squat-dumbbell",
    "leg-extension-machine",
    "squat-dumbbell",
    "front-squat-barbell",
    "goblet-squat-kettlebell",
    "hack-squat-machine",
    "squat-smith-machine",
    "squat-bodyweight",
    "lunge-bodyweight",
  ],
  hamstrings: [
    "romanian-deadlift-barbell",
    "lying-leg-curl-machine",
    "romanian-deadlift-dumbbell",
    "seated-leg-curl-machine",
    "nordic-curl",
  ],
  glutes: [
    "hip-thrust-barbell",
    "hip-thrust-machine",
    "reverse-lunge-dumbbell",
    "cable-pull-through",
    "kettlebell-swing",
    "glute-kickback-cable",
  ],
  calves: [
    "standing-calf-raise-machine",
    "calf-press-on-leg-press",
    "seated-calf-raise-machine",
    "standing-calf-raise-dumbbell",
    "standing-calf-raise-smith-machine",
    "seated-calf-raise-plate-loaded",
  ],
  abs: ["cable-crunch", "hanging-leg-raise", "plank", "crunch-machine", "crunch", "lying-leg-raise"],
};
