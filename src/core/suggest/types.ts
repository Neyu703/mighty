import type { Equipment } from "../../data/muscles";
import type { Scheme } from "../../data/progression";
import type { Supply } from "../plates";
import type { Session } from "../stats";
import type { Exercise, SetEntry, WeightUnit } from "../types";

export type Reason =
  | { kind: "moreWeight"; sets: number; reps: number }
  | { kind: "lessAssistance"; sets: number; reps: number }
  | { kind: "moreReps"; reps: number; top: number }
  | { kind: "moreTime"; seconds: number }
  | { kind: "linear"; reps: number }
  | { kind: "repeat"; reps: number }
  | { kind: "easy"; repsLeft: number }
  | { kind: "hard" }
  | { kind: "afterBreak"; days: number }
  | { kind: "comeback"; days: number }
  | { kind: "plateau"; sessions: number }
  | { kind: "deload"; weeks: number };

export interface Suggestion {
  /** Kilograms; null for exercises without weight. */
  weight: number | null;
  reps: number | null;
  seconds: number | null;
  reason: Reason;
}

export interface SuggestInput {
  exercise: Exercise;
  /** The progression scheme of the exercise; double progression when missing. */
  scheme?: Scheme;
  /** Finished sessions of this exercise, newest first. */
  history: Session[];
  unit: WeightUnit;
  /** Epoch milliseconds. */
  now: number;
  /** Own weight steps in the chosen unit. */
  steps?: Partial<Record<Equipment, number>>;
  /** Own rep range for all exercises that set none. */
  range?: [number, number];
  /** Bar and plates, or the weights there are; suggestions then only ask for what can be loaded. */
  loading?: Supply | null;
  /** In a planned deload week: after how many weeks of training it comes. */
  deload?: number;
  /** The targets of the routine for this exercise; it goes before every other range. */
  targetRange?: [number, number];
  /** Sets above this effort do not earn a step up. */
  targetRpe?: number;
}

/** What one session amounts to: the hardest load and the sets done with it. */
export interface TopSets {
  /** Kilograms; 0 without weight. */
  load: number;
  sets: SetEntry[];
}

/** Everything a rule may look at, worked out once. */
export interface RuleContext extends SuggestInput, TopSets {
  daysSince: number;
  /** Target range in reps. */
  range: [number, number];
  /** The weakest top set. */
  lowestReps: number;
  lowestSeconds: number;
  /** Whether a weight is part of the exercise. */
  weighted: boolean;
}

/** One independent rule; null passes on to the next one. */
export type Rule = (context: RuleContext) => Suggestion | null;
