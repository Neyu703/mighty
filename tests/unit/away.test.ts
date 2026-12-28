import { describe, expect, it } from "vitest";
import { awayOn, isAwayWeek, isRange, parseAway, withAway, type Away } from "../../src/core/away";
import { mondayOf, streakOf } from "../../src/core/insights";
import { agendaOf, NO_PLAN } from "../../src/core/weekPlan";
import { yearReviewOf } from "../../src/core/yearReview";
import type { Template } from "../../src/core/types";
import { createAppStore } from "../../src/store";
import { editorSlice } from "../../src/store/slices";
import { workout } from "./data";

/** June 2026 starts on a Monday. */
const june = (day: number) => new Date(2026, 5, day, 12).getTime();
const flu: Away = { id: "flu", reason: "sick", from: "2026-06-10", to: "2026-06-16" };
const trip: Away = { id: "trip", reason: "travel", from: "2026-06-03", to: "2026-06-03" };
const skipped = (list: Away[]) => (monday: number) => isAwayWeek(list, monday);
const trained = (...days: number[]) => days.map((day) => workout(`w${day}`, june(day), []));

describe("time off", () => {
  it("covers its first and last day and every week it touches", () => {
    expect([9, 10, 16, 17].map((day) => awayOn([flu], june(day))?.id)).toEqual([undefined, "flu", "flu", undefined]);
    expect([1, 8, 15, 22].map((day) => isAwayWeek([flu], mondayOf(june(day), 0)))).toEqual([false, true, true, false]);
  });

  it("is kept in order, and an entry replaces itself", () => {
    expect(withAway([flu], trip)).toEqual([trip, flu]);
    expect(withAway([trip], flu)).toEqual([trip, flu]);
    expect(withAway([trip, flu], { ...flu, reason: "injured" })).toEqual([trip, { ...flu, reason: "injured" }]);
  });

  it("needs two days in order", () => {
    expect(isRange("2026-06-01", "2026-06-01")).toBe(true);
    expect([isRange("", "2026-06-01"), isRange("2026-06-01", ""), isRange("2026-06-02", "2026-06-01")]).toEqual([
      false,
      false,
      false,
    ]);
  });

  it("reads what was stored and drops the rest", () => {
    expect(parseAway("x")).toBeUndefined();
    expect(parseAway([flu, null, { ...flu, reason: "lazy" }, { ...flu, id: 1 }, { ...flu, to: "2026" }])).toEqual([
      flu,
    ]);
  });

  it("neither counts for the streak nor ends it", () => {
    const history = trained(2, 23, 30);
    expect(streakOf(history, 1, june(30)).weeks).toBe(2);
    expect(streakOf(history, 1, june(30), skipped([flu])).weeks).toBe(3);
    // Trained all the same, the week counts
    expect(streakOf(trained(2, 9, 23, 30), 1, june(30), skipped([flu])).weeks).toBe(4);
    const longest = (list: Away[]) =>
      yearReviewOf(history, () => "reps", 2026, undefined, undefined, skipped(list)).streak;
    expect([longest([]), longest([flu]), longest([{ ...flu, to: flu.from }])]).toEqual([2, 3, 2]);
  });

  it("leaves no planned session missed, and the next one comes after it", () => {
    const push: Template = { id: "push", name: "Push", notes: "", exercises: [] };
    const plan = { ...NO_PLAN, days: [["push"], [], ["push"], [], ["push"], [], []] };
    const isAway = (day: number) => awayOn([{ ...flu, from: "2026-06-08", to: "2026-06-12" }], day) !== undefined;
    const due = agendaOf(plan, [push], [], june(9));
    const off = agendaOf(plan, [push], [], june(9), isAway);
    expect([due.missed.length, new Date(due.next!.day).getDate()]).toEqual([1, 10]);
    expect([off.missed.length, new Date(off.next!.day).getDate()]).toEqual([0, 15]);
  });

  it("is told apart from a workout that is only set aside", () => {
    const store = createAppStore();
    store.dispatch(editorSlice.actions.workoutStarted(workout("w", 1, [])));
    store.dispatch(editorSlice.actions.detailsChanged({ target: "workout", aside: true }));
    expect(store.getState().editor.workout!.aside).toBe(true);
    expect(store.getState().settings.away).toEqual([]);
  });
});
