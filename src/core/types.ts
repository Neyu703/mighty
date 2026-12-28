import type { BlockWeek } from "./block";
import type { Settings } from "./settings";
import type { BodyKind } from "../data/body";
import type { Feedback } from "../data/feedback";
import type { Measurement, SetType } from "../data/measurements";
import type { Equipment, Muscle } from "../data/muscles";

export type WeightUnit = "kg" | "lb";
export type LengthUnit = "cm" | "in";
export type Language = "en" | "de";
export type { Settings };

export interface Exercise {
  id: string;
  name: string;
  /** Built-in exercises only, with further words a search should find. */
  germanName?: string;
  aliases?: string[];
  /** Set on copies shown under their German name; exports and imports use this one. */
  englishName?: string;
  equipment: Equipment;
  measurement: Measurement;
  primary: Muscle[];
  secondary: Muscle[];
  /** Logged per side. */
  unilateral: boolean;
  /** Path of a preview picture, shown when present. */
  image?: string;
  /** Own link to a video showing the form. */
  video?: string;
  /** Own target range for the progression suggestion. */
  repRange?: [number, number];
}

export interface SetEntry {
  id: string;
  type: SetType;
  /** Kilograms. */
  weight: number | null;
  reps: number | null;
  /** Metres. */
  distance: number | null;
  seconds: number | null;
  /** Resistance level of a machine. */
  level?: number | null;
  /** Percent. */
  incline?: number | null;
  calories?: number | null;
  /** Share of the training max in percent; the weight is worked out when a workout starts. */
  percent?: number | null;
  /** Share of the top set in percent, which the weight of a back-off set follows; null once it was typed in. */
  share?: number | null;
  rpe: number | null;
  side: "left" | "right" | null;
  notes: string;
  done: boolean;
  /** When it was ticked in the running workout; missing in imports and older data. */
  doneAt?: number;
  /** Own rest after this set in seconds; missing or null uses the one of the exercise. */
  restSeconds?: number | null;
}

/** What a routine aims for in one of its exercises; everything left out behaves as before. */
export interface EntryTargets {
  minReps?: number | null;
  maxReps?: number | null;
  targetRpe?: number | null;
}

export interface WorkoutExercise extends EntryTargets {
  id: string;
  exerciseId: string;
  notes: string;
  /** Exercises sharing this id are performed as a superset. */
  supersetId: string | null;
  /** Rest after each set in seconds; null uses the default. */
  restSeconds: number | null;
  /** Exercises to train instead when the machine is taken, first choice first. */
  substitutes?: string[];
  /** The planned exercise while a substitute is trained in its place. */
  standsInFor?: string;
  sets: SetEntry[];
}

export interface Workout {
  id: string;
  /** The template it was started from. */
  templateId?: string;
  /** How the muscles felt, asked after finishing. */
  feedback?: Partial<Record<Muscle, Feedback>>;
  /** Started as a shortened version of its template. */
  shortened?: boolean;
  /** The programme session it counts as. */
  programme?: ProgrammeSlot;
  name: string;
  /** Epoch milliseconds. */
  startedAt: number;
  endedAt: number | null;
  /** Interruptions in order; the end is null while one lasts. */
  pauses?: { from: number; to: number | null }[];
  /** Not to be used for suggestions, e.g. a bad day or a test. */
  aside?: boolean;
  notes: string;
  /** How the session felt, if it was rated. */
  rating?: SessionRating;
  exercises: WorkoutExercise[];
}

/** Both scores run from 1 to 5. */
export interface SessionRating {
  effort: number | null;
  energy: number | null;
  /** Free words such as sleep or illness. */
  tags: string[];
}

export interface Template {
  id: string;
  name: string;
  /** Absent or empty: in no folder. */
  folder?: string;
  notes: string;
  exercises: WorkoutExercise[];
}

export interface ProgrammeSlot {
  id: string;
  /** Sessions of the programme before this one. */
  position: number;
  /** What the block week asks for; absent without a block. */
  target?: Pick<BlockWeek, "rir" | "deload">;
}

/** Templates trained in a weekly order over several weeks. */
export interface Programme {
  id: string;
  name: string;
  weeks: number;
  /** Load added per week in percent of the template weights. */
  step: number;
  /** Sets and effort per week; absent for a plain programme. */
  block?: BlockWeek[];
  /** Template ids of one week, in order. */
  sessions: string[];
  /** Null while it is not running. */
  startedAt: number | null;
  paused: boolean;
  /** Sessions passed over without training them, as a position. */
  skipped: number;
}

export interface RestTimer {
  /** Epoch milliseconds; derived from timestamps so a suspended page stays correct. */
  endsAt: number;
  totalSeconds: number;
  /** The set after which this rest runs. */
  setId?: string;
}

/** One logged value about the body. */
export interface BodyEntry {
  id: string;
  kind: BodyKind;
  /** Epoch milliseconds. */
  time: number;
  value: number;
}

/** Everything that is stored on the device and contained in a backup. */
export interface AppData {
  settings: Settings;
  workouts: Workout[];
  templates: Template[];
  customExercises: Exercise[];
  body: BodyEntry[];
  programmes: Programme[];
}
