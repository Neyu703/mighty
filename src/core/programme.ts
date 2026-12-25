import { fittedBlock, type BlockWeek } from "./block";
import { newId } from "./ids";
import type { Programme, Template, WeightUnit, Workout } from "./types";
import { fromKg, toKg } from "./units";
import { createSet } from "./workout";
import { BLOCK } from "../data/block";
import type { ReadyPlan } from "../data/programmes";

export type ProgrammeStatus = "idle" | "active" | "paused" | "finished";

export const totalSessions = (programme: Programme): number => programme.weeks * programme.sessions.length;

/**
 * How many sessions lie behind: the last one trained or skipped, counted from the history,
 * so that deleting a workout brings its session back.
 */
export const nextPosition = (programme: Programme, workouts: readonly Workout[]): number =>
  workouts.reduce(
    (next, workout) =>
      workout.programme?.id === programme.id && workout.startedAt >= (programme.startedAt ?? Infinity)
        ? Math.max(next, workout.programme.position + 1)
        : next,
    programme.skipped,
  );

export function statusOf(programme: Programme, workouts: readonly Workout[]): ProgrammeStatus {
  if (programme.startedAt === null) {
    return "idle";
  }
  if (nextPosition(programme, workouts) >= totalSessions(programme)) {
    return "finished";
  }
  return programme.paused ? "paused" : "active";
}

export interface Session {
  /** Counted from 1. */
  week: number;
  day: number;
  templateId: string;
  /** Weights in percent of the template. */
  load: number;
  /** Sets and effort of this week, in a block. */
  target?: BlockWeek;
}

export function sessionAt(programme: Programme, position: number): Session {
  const length = programme.sessions.length;
  const week = Math.floor(position / length);
  const target = programme.block && fittedBlock(programme.block, programme.weeks)[week];
  return {
    week: week + 1,
    day: (position % length) + 1,
    templateId: programme.sessions[position % length]!,
    load: target?.deload ? BLOCK.deloadLoad : 100 + programme.step * week,
    ...(target && { target }),
  };
}

/** The template with its weights raised for this week, rounded to half a unit of what the lifter reads. */
export function scaled(template: Template, load: number, unit: WeightUnit): Template {
  if (load === 100) {
    return template;
  }
  return {
    ...template,
    exercises: template.exercises.map((entry) => ({
      ...entry,
      sets: entry.sets.map((set) =>
        set.weight === null
          ? set
          : { ...set, weight: toKg(Math.round((fromKg(set.weight, unit) * load) / 50) / 2, unit) },
      ),
    })),
  };
}

export const started = (programme: Programme, now: number): Programme => ({
  ...programme,
  startedAt: now,
  paused: false,
  skipped: 0,
});

/** A ready-made plan as own templates, in a folder of its name, and the programme that runs them. */
export function adopt(plan: ReadyPlan, name: string): { programme: Programme; templates: Template[] } {
  const templates = plan.sessions.map((session) => ({
    id: newId(),
    name: session.name,
    folder: name,
    notes: "",
    exercises: session.exercises.map(([exerciseId, sets]) => ({
      id: newId(),
      exerciseId,
      notes: "",
      supersetId: null,
      restSeconds: null,
      sets: Array.from({ length: sets }, () => createSet()),
    })),
  }));
  const programme: Programme = {
    id: newId(),
    name,
    weeks: plan.weeks,
    step: plan.step,
    sessions: templates.map((template) => template.id),
    startedAt: null,
    paused: false,
    skipped: 0,
  };
  return { programme, templates };
}
