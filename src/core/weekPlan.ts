/** Templates on fixed days of the week, and single sessions that were moved without changing it. */
import { dayStart } from "./calendar";
import { mondayOf } from "./insights";
import { isFrom } from "./templates";
import type { Template, Workout } from "./types";

/** A calendar date such as "2026-12-28": the same day in every time zone. */
export type DayKey = string;

export interface MovedSession {
  templateId: string;
  /** The day it stands on in the week. */
  from: DayKey;
  to: DayKey;
}

export interface WeekPlan {
  /** Template ids by weekday, Monday first; an empty day is a rest day. */
  days: string[][];
  /** The first day the week counts from, so that a new plan has nothing missed. */
  since: DayKey;
  moves: MovedSession[];
}

export interface PlannedSession {
  template: Template;
  /** Local midnight of the day it is due. */
  day: number;
  /** The day it stands on in the week; another one than `day` once it was moved. */
  from: number;
  done: boolean;
}

const WEEK = 7;

export const NO_PLAN: WeekPlan = { days: Array.from({ length: WEEK }, () => []), since: "", moves: [] };

export const hasPlan = (plan: WeekPlan): boolean => plan.days.some((day) => day.length > 0);

export function dayKey(time: number): DayKey {
  const day = new Date(time);
  const two = (value: number) => String(value).padStart(2, "0");
  return `${day.getFullYear()}-${two(day.getMonth() + 1)}-${two(day.getDate())}`;
}

/** Local midnight, `count` calendar days later. */
export function addDays(time: number, count: number): number {
  const day = new Date(time);
  return new Date(day.getFullYear(), day.getMonth(), day.getDate() + count).getTime();
}

/** 0 is Monday. */
export const weekdayOf = (time: number): number => (new Date(time).getDay() + 6) % WEEK;

export function timeOf(key: DayKey): number {
  const [year, month, day] = key.split("-").map(Number) as [number, number, number];
  return new Date(year, month - 1, day).getTime();
}

/** Whether the session a move is about is still part of the week, or belongs to one from before it changed. */
const stands = ({ days, since }: WeekPlan, { templateId, from }: MovedSession): boolean =>
  from < since || days[weekdayOf(timeOf(from))]!.includes(templateId);

function plannedOn(plan: WeekPlan, templates: readonly Template[], day: number): PlannedSession[] {
  const key = dayKey(day);
  const movedAway = (id: string) => plan.moves.some((move) => move.templateId === id && move.from === key);
  const regular = key < plan.since ? [] : plan.days[weekdayOf(day)]!.filter((id) => !movedAway(id));
  const arrived = plan.moves.filter((move) => move.to === key && stands(plan, move));
  return [
    ...regular.map((templateId) => ({ templateId, from: day })),
    ...arrived.map(({ templateId, from }) => ({ templateId, from: timeOf(from) })),
  ].flatMap(({ templateId, from }) => {
    // One whose template was deleted is no longer offered
    const template = templates.find((item) => item.id === templateId);
    return template ? [{ template, day, from, done: false }] : [];
  });
}

/**
 * The sessions of the week around a moment, in order. A workout ticks off the session of its day, or else the
 * first one of that template in the week: training a day early or late does not leave it open.
 */
export function weekSessions(
  plan: WeekPlan,
  templates: readonly Template[],
  workouts: readonly Workout[],
  time: number,
): PlannedSession[] {
  const monday = mondayOf(time, 0);
  const sessions = Array.from({ length: WEEK }, (_, index) => addDays(monday, index)).flatMap((day) =>
    plannedOn(plan, templates, day),
  );
  const end = addDays(monday, WEEK);
  const trained = workouts.filter((workout) => workout.startedAt >= monday && workout.startedAt < end);
  const tick = (workout: Workout, sameDay: boolean): boolean => {
    const session = sessions.find(
      ({ template, day, done }) =>
        !done && isFrom(workout, template) && (!sameDay || day === dayStart(workout.startedAt)),
    );
    if (session) {
      session.done = true;
    }
    return session !== undefined;
  };
  trained.filter((workout) => !tick(workout, true)).forEach((workout) => tick(workout, false));
  return sessions;
}

export interface Agenda {
  today: PlannedSession[];
  /** Earlier this week and not trained. */
  missed: PlannedSession[];
  /** The first open one after today, in this week or the next. */
  next: PlannedSession | null;
}

export function agendaOf(
  plan: WeekPlan,
  templates: readonly Template[],
  workouts: readonly Workout[],
  now: number,
  /** Days on which nothing is expected. */
  isAway: (day: number) => boolean = () => false,
): Agenda {
  const today = dayStart(now);
  const week = weekSessions(plan, templates, workouts, now);
  const following = weekSessions(plan, templates, workouts, addDays(mondayOf(now, 0), WEEK));
  return {
    today: week.filter((session) => session.day === today),
    missed: week.filter((session) => session.day < today && !session.done && !isAway(session.day)),
    next:
      [...week, ...following].find((session) => session.day > today && !session.done && !isAway(session.day)) ?? null,
  };
}

/** Puts one session on another day; back on its own day, it is no longer moved. */
export function moveSession(plan: WeekPlan, { template, from }: PlannedSession, to: number): WeekPlan {
  const key = dayKey(from);
  const others = plan.moves.filter((move) => move.templateId !== template.id || move.from !== key);
  return {
    ...plan,
    moves: to === from ? others : [...others, { templateId: template.id, from: key, to: dayKey(to) }],
  };
}

/** A changed week counts from today on; moves from before this week are of no use any more. */
export function withDays(plan: WeekPlan, days: string[][], now: number): WeekPlan {
  const monday = dayKey(mondayOf(now, 0));
  return { days, since: dayKey(now), moves: plan.moves.filter((move) => move.to >= monday) };
}

export const isKey = (value: unknown): value is DayKey =>
  typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);

/** @returns undefined for anything that is not a week, unusable parts of one are dropped */
export function parseWeekPlan(stored: unknown): WeekPlan | undefined {
  const { days, since, moves } = (stored ?? {}) as Record<string, unknown>;
  if (!Array.isArray(days) || days.length !== WEEK) {
    return undefined;
  }
  return {
    days: days.map((day: unknown) =>
      Array.isArray(day) ? [...new Set(day.filter((id): id is string => typeof id === "string"))] : [],
    ),
    since: isKey(since) ? since : "",
    moves: (Array.isArray(moves) ? moves : []).flatMap((move: unknown) => {
      const { templateId, from, to } = (move ?? {}) as Record<string, unknown>;
      return typeof templateId === "string" && isKey(from) && isKey(to) ? [{ templateId, from, to }] : [];
    }),
  };
}
