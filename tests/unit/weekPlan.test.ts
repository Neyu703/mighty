import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { mergeData } from "../../src/core/backup";
import { DEFAULT_SETTINGS, upgradeSettings } from "../../src/core/settings";
import type { AppData, Template, Workout } from "../../src/core/types";
import { addDays, dayKey, weekdayOf } from "../../src/core/calendar";
import {
  agendaOf,
  hasPlan,
  moveSession,
  NO_PLAN,
  parseWeekPlan,
  weekSessions,
  withDays,
  type PlannedSession,
  type WeekPlan,
} from "../../src/core/weekPlan";
import { workout } from "./data";

const zone = process.env.TZ;
beforeAll(() => {
  process.env.TZ = "Europe/Berlin";
});
afterAll(() => {
  process.env.TZ = zone;
});

const template = (id: string): Template => ({ id, name: id, notes: "", exercises: [] });
const templates = ["push", "pull", "legs"].map(template);
/** Push on Monday, pull on Wednesday, legs and push on Friday. */
const plan: WeekPlan = { days: [["push"], [], ["pull"], [], ["legs", "push"], [], []], since: "", moves: [] };
/** A day of June 2026, which starts on a Monday. */
const june = (day: number, hour = 0) => new Date(2026, 5, day, hour).getTime();
const trained = (id: string, day: number): Workout => ({ ...workout(id, june(day, 18), []), templateId: id });
const short = (sessions: PlannedSession[]) =>
  sessions.map(({ template: { id }, day, done }) => `${id} ${new Date(day).getDate()}${done ? " done" : ""}`);
const session = (id: string, day: number, from = day): PlannedSession => ({
  template: template(id),
  day: june(day),
  from: june(from),
  done: false,
});

describe("days", () => {
  it("are calendar dates, also across a clock change", () => {
    const saturday = new Date(2026, 2, 28).getTime();
    expect(dayKey(new Date(2026, 0, 5, 23, 59).getTime())).toBe("2026-01-05");
    expect(addDays(saturday, 2)).toBe(new Date(2026, 2, 30).getTime());
    expect([june(1), june(7)].map(weekdayOf)).toEqual([0, 6]);
  });
});

describe("weekSessions", () => {
  it("lists the week in order", () => {
    expect(short(weekSessions(plan, templates, [], june(3, 12)))).toEqual(["push 1", "pull 3", "legs 5", "push 5"]);
    expect(hasPlan(plan)).toBe(true);
    expect(hasPlan(NO_PLAN)).toBe(false);
    expect(weekSessions(NO_PLAN, templates, [], june(3))).toEqual([]);
  });

  it("leaves out templates that were deleted and days from before the plan", () => {
    expect(short(weekSessions({ ...plan, since: "2026-06-03" }, templates.slice(1), [], june(3)))).toEqual([
      "pull 3",
      "legs 5",
    ]);
  });

  it("ticks off the session of the day before one that is open", () => {
    expect(short(weekSessions(plan, templates, [trained("push", 5)], june(3)))[0]).toBe("push 1");
    expect(short(weekSessions(plan, templates, [trained("push", 5)], june(3)))[3]).toBe("push 5 done");
  });

  it("ticks off a session that was trained on another day of the week, each only once", () => {
    const early = [trained("pull", 2), trained("pull", 2), trained("push", 2)];
    expect(short(weekSessions(plan, templates, early, june(3)))).toEqual([
      "push 1 done",
      "pull 3 done",
      "legs 5",
      "push 5",
    ]);
    expect(short(weekSessions(plan, templates, [trained("pull", 8)], june(3)))[1]).toBe("pull 3");
  });
});

describe("agendaOf", () => {
  it("knows what is due, missed and next", () => {
    const { today, missed, next } = agendaOf(plan, templates, [trained("legs", 5)], june(5, 20));
    expect(short(today)).toEqual(["legs 5 done", "push 5"]);
    expect(short(missed)).toEqual(["push 1", "pull 3"]);
    expect(short([next!])).toEqual(["push 8"]);
  });

  it("has nothing next without a plan", () => {
    expect(agendaOf(NO_PLAN, templates, [], june(5))).toEqual({ today: [], missed: [], next: null });
  });
});

describe("a moved session", () => {
  it("stands on its new day only, and goes back", () => {
    const moved = moveSession(plan, session("pull", 3), june(4));
    expect(short(weekSessions(moved, templates, [], june(3)))).toEqual(["push 1", "pull 4", "legs 5", "push 5"]);
    expect(weekSessions(moved, templates, [], june(3))[1]!.from).toBe(june(3));
    const again = moveSession(moved, session("pull", 4, 3), june(6));
    expect(again.moves).toEqual([{ templateId: "pull", from: "2026-06-03", to: "2026-06-06" }]);
    expect(moveSession(again, session("pull", 6, 3), june(3)).moves).toEqual([]);
  });

  it("can go to the next week and leaves other moves alone", () => {
    const moved = moveSession(moveSession(plan, session("legs", 5), june(9)), session("push", 5), june(6));
    expect(short(weekSessions(moved, templates, [], june(3)))).toEqual(["push 1", "pull 3", "push 6"]);
    expect(short(weekSessions(moved, templates, [], june(9)))).toContain("legs 9");
  });

  it("outlives a new week plan only while it still belongs to it", () => {
    const moved = [session("push", 1), session("pull", 3), session("legs", 5)].reduce(
      (current, item) => moveSession(current, item, june(6)),
      plan,
    );
    const changed = withDays(moved, [[], [], ["pull"], [], [], [], []], june(3));
    expect(changed.since).toBe("2026-06-03");
    // Push was missed before the change, legs are no longer part of the week
    expect(short(weekSessions(changed, templates, [], june(3)))).toEqual(["push 6", "pull 6"]);
    expect(withDays(moved, moved.days, june(9)).moves).toEqual([]);
  });
});

describe("the stored plan", () => {
  it("drops what cannot be used", () => {
    expect(upgradeSettings({}).weekPlan).toEqual(NO_PLAN);
    expect(parseWeekPlan(null)).toBeUndefined();
    expect(parseWeekPlan({ days: [["push"]] })).toBeUndefined();
    const good = { templateId: "push", from: "2026-06-01", to: "2026-06-02" };
    expect(
      parseWeekPlan({
        days: [["push", 3, "push"], "x", [], [], [], [], []],
        since: 5,
        moves: [good, null, { ...good, to: "soon" }, { ...good, from: 1 }, { ...good, templateId: 1 }],
      }),
    ).toEqual({ days: [["push"], [], [], [], [], [], []], since: "", moves: [good] });
    expect(parseWeekPlan({ ...plan, since: "2026-06-01", moves: "none" })).toEqual({ ...plan, since: "2026-06-01" });
  });

  it("stays when a backup without one is added", () => {
    const data = (settings: Partial<AppData["settings"]>): AppData => ({
      settings: settings as AppData["settings"],
      workouts: [],
      templates: [],
      customExercises: [],
      body: [],
      programmes: [],
    });
    const mine = data({ ...DEFAULT_SETTINGS, weekPlan: plan });
    expect(mergeData(mine, data({})).settings.weekPlan).toEqual(plan);
    expect(mergeData(mine, data({ weekPlan: { ...plan, since: "2026-06-01" } })).settings.weekPlan.since).toBe(
      "2026-06-01",
    );
  });
});
