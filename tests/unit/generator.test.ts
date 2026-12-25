import { describe, expect, it } from "vitest";
import { generatePlan, type Lifter, type PlanRequest } from "../../src/core/generator";
import type { Exercise } from "../../src/core/types";
import { CATALOGUE } from "../../src/data/catalogue";
import { DAYS_PER_WEEK, DEFAULT_EQUIPMENT, GOALS, POOLS } from "../../src/data/generator";
import type { Muscle } from "../../src/data/muscles";

const lifter: Lifter = { exercises: CATALOGUE, favourites: [], hidden: [], weeklySets: () => 10 };
const request: PlanRequest = { goal: "muscle", days: 3, equipment: DEFAULT_EQUIPMENT };
const byId = new Map(CATALOGUE.map((exercise) => [exercise.id, exercise]));

describe("plan generator", () => {
  it("has only pool entries that exist and train their muscle first", () => {
    for (const [muscle, ids] of Object.entries(POOLS)) {
      expect(ids.filter((id) => byId.get(id)?.primary[0] !== (muscle as Muscle))).toEqual([]);
    }
  });

  it("builds a session per day for every goal", () => {
    for (const goal of GOALS) {
      for (const days of DAYS_PER_WEEK) {
        const plan = generatePlan({ ...request, goal, days }, lifter, "Plan");
        expect(plan.templates).toHaveLength(days);
        expect(plan.programme.sessions).toEqual(plan.templates.map((template) => template.id));
        expect(plan.missing).toEqual([]);
        for (const template of plan.templates) {
          const ids = template.exercises.map((entry) => entry.exerciseId);
          expect(new Set(ids).size).toBe(ids.length);
          expect(template.folder).toBe("Plan");
        }
      }
    }
  });

  it("only uses the chosen equipment and names what it cannot cover", () => {
    const plan = generatePlan({ ...request, equipment: ["bodyweight"] }, lifter, "Home");
    const used = plan.templates.flatMap((template) => template.exercises.map((entry) => byId.get(entry.exerciseId)!));
    expect(used.every((exercise) => exercise.equipment === "bodyweight")).toBe(true);
    expect(plan.missing).toContain("shoulders");
  });

  it("creates nothing without equipment", () => {
    const plan = generatePlan({ ...request, equipment: [] }, lifter, "Empty");
    expect(plan.templates).toEqual([]);
    expect(plan.programme.sessions).toEqual([]);
  });

  it("sets reps, or seconds for timed exercises, and the rest of the goal", () => {
    const plan = generatePlan({ ...request, goal: "strength", days: 2 }, { ...lifter, favourites: ["plank"] }, "P");
    const entries = plan.templates.flatMap((template) => template.exercises);
    expect(entries.find((entry) => entry.exerciseId === "plank")!.sets[0]).toMatchObject({ seconds: 30, reps: null });
    expect(entries.find((entry) => entry.exerciseId === "squat-barbell")!.sets[0]).toMatchObject({
      reps: 5,
      weight: null,
    });
    expect(entries.every((entry) => entry.restSeconds === 180)).toBe(true);
  });

  it("splits the weekly sets over the sessions within the limits of the goal", () => {
    const setsFor = (weekly: number) =>
      generatePlan(request, { ...lifter, weeklySets: () => weekly }, "P").templates[0]!.exercises[0]!.sets.length;
    expect(setsFor(6)).toBe(3);
    expect(setsFor(1)).toBe(2);
    expect(setsFor(40)).toBe(4);
  });

  it("leaves out muscles without a target and hidden exercises, and prefers favourites", () => {
    const plan = generatePlan(
      request,
      {
        ...lifter,
        favourites: ["bench-press-dumbbell", "gone", "rowing-machine"],
        hidden: ["squat-barbell"],
        weeklySets: (muscle) => (muscle === "abs" ? 0 : 10),
      },
      "P",
    );
    const ids = plan.templates.flatMap((template) => template.exercises.map((entry) => entry.exerciseId));
    expect(ids).toContain("bench-press-dumbbell");
    expect(ids).not.toContain("squat-barbell");
    expect(ids).not.toContain("rowing-machine");
    expect(ids.map((id) => byId.get(id)!.primary[0])).not.toContain("abs");
  });

  it("can use an own exercise marked as favourite", () => {
    const own: Exercise = { ...byId.get("bench-press-barbell")!, id: "own", name: "Own press" };
    const plan = generatePlan(request, { ...lifter, exercises: [...CATALOGUE, own], favourites: ["own"] }, "P");
    expect(plan.templates[0]!.exercises.map((entry) => entry.exerciseId)).toContain("own");
  });
});
