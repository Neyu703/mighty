import type { Template, Workout } from "../../core/types";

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

/**
 * When a template was last trained. Workouts from before templates were remembered are matched by name.
 * @param workouts newest first
 */
export const lastTrained = (template: Template, workouts: Workout[]): number | null =>
  workouts.find((workout) => (workout.templateId ? workout.templateId === template.id : workout.name === template.name))
    ?.startedAt ?? null;

/** Whole calendar days between two moments, in local time. */
export function daysBetween(earlier: number, later: number): number {
  const midnight = (moment: number) => new Date(moment).setHours(0, 0, 0, 0);
  // Rounded, because a day with a clock change is not 24 hours long
  return Math.round((midnight(later) - midnight(earlier)) / 86_400_000);
}
