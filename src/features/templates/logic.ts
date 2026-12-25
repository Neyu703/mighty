import { secondsOf } from "../../core/insights";
import type { Settings } from "../../core/settings";
import type { Template, Workout } from "../../core/types";
import { restOf } from "../../core/workout";

export interface FolderSection {
  /** Empty for templates that are in no folder. */
  folder: string;
  templates: Template[];
}

/** Templates without a folder first, then the folders by name. */
export function folderSections(templates: Template[]): FolderSection[] {
  const folders = [...new Set(templates.map((template) => template.folder ?? ""))];
  return folders
    .sort((first, second) => first.localeCompare(second))
    .map((folder) => ({ folder, templates: templates.filter((template) => (template.folder ?? "") === folder) }));
}

/** Workouts from before templates were remembered are matched by name. */
const isFrom = (workout: Workout, template: Template): boolean =>
  workout.templateId ? workout.templateId === template.id : workout.name === template.name;

/**
 * When a template was last trained.
 * @param workouts newest first
 */
export const lastTrained = (template: Template, workouts: Workout[]): number | null =>
  workouts.find((workout) => isFrom(workout, template))?.startedAt ?? null;

/** Whole calendar days between two moments, in local time. */
export function daysBetween(earlier: number, later: number): number {
  const midnight = (moment: number) => new Date(moment).setHours(0, 0, 0, 0);
  // Rounded, because a day with a clock change is not 24 hours long
  return Math.round((midnight(later) - midnight(earlier)) / 86_400_000);
}

/**
 * The template of a rotating folder that is due: the one trained longest ago, never trained ones first
 * and in their order. In a regular cycle that is the one after the last, and a skipped day stays due.
 * @param workouts newest first
 */
export function nextInRotation(templates: Template[], workouts: Workout[]): Template | null {
  const due = templates.map((template) => ({ template, trained: lastTrained(template, workouts) ?? 0 }));
  due.sort((first, second) => first.trained - second.trained);
  return due[0]?.template ?? null;
}

/** How many of the latest sessions say how long a template takes. */
const SESSIONS_FOR_DURATION = 5;
/** Longer sessions were most likely never ended. */
const LONGEST_SESSION = 4 * 3600;
const SET_SECONDS = 40;
/** Walking over and setting up. */
const EXERCISE_SECONDS = 60;
const ROUND_MINUTES = 5;

const median = (values: number[]): number => {
  const sorted = [...values].sort((first, second) => first - second);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
};

/**
 * How long a template takes, rounded to five minutes: the median of its latest sessions, or a guess
 * from its sets and rests while it was never trained.
 * @param workouts newest first
 * @returns null for a template without sets
 */
export function estimatedMinutes(template: Template, workouts: Workout[], settings: Settings): number | null {
  const sets = template.exercises.flatMap((entry) => entry.sets.map((set) => ({ set, rest: entry.restSeconds })));
  if (sets.length === 0) {
    return null;
  }
  const past = workouts
    .filter((workout) => isFrom(workout, template) && !workout.shortened)
    .map(secondsOf)
    .filter((seconds) => seconds >= 60 && seconds <= LONGEST_SESSION)
    .slice(0, SESSIONS_FOR_DURATION);
  const seconds = past.length
    ? median(past)
    : template.exercises.length * EXERCISE_SECONDS +
      sets.reduce((total, { set, rest }) => total + SET_SECONDS + restOf(settings, rest, set), 0);
  return Math.max(ROUND_MINUTES, Math.round(seconds / 60 / ROUND_MINUTES) * ROUND_MINUTES);
}
