import { describe, expect, it } from "vitest";
import { mergeData, readBackup, writeBackup } from "../../src/core/backup";
import { DEFAULT_SETTINGS } from "../../src/core/settings";
import { adopt, nextPosition, scaled, sessionAt, started, statusOf, totalSessions } from "../../src/core/programme";
import { createAppStore } from "../../src/store";
import { dataLoaded } from "../../src/store/slices";
import type { Programme, Template, Workout } from "../../src/core/types";
import { toKg } from "../../src/core/units";
import { CATALOGUE } from "../../src/data/catalogue";
import { READY_PLANS } from "../../src/data/programmes";

const programme: Programme = {
  id: "p",
  name: "P",
  weeks: 2,
  step: 2.5,
  sessions: ["a", "b"],
  startedAt: 100,
  paused: false,
  skipped: 0,
};
const done = (position: number, startedAt = 200, id = "p") => ({ startedAt, programme: { id, position } }) as Workout;

describe("programmes", () => {
  it("continues after the last session of this run", () => {
    expect(nextPosition(programme, [])).toBe(0);
    expect(nextPosition(programme, [done(1), done(0), done(3, 50), done(3, 200, "other"), {} as Workout])).toBe(2);
    expect(nextPosition({ ...programme, skipped: 3 }, [done(0)])).toBe(3);
    expect(nextPosition({ ...programme, startedAt: null }, [done(1)])).toBe(0);
  });

  it("knows its status", () => {
    expect(totalSessions(programme)).toBe(4);
    expect(statusOf(programme, [])).toBe("active");
    expect(statusOf({ ...programme, paused: true }, [])).toBe("paused");
    expect(statusOf(programme, [done(3)])).toBe("finished");
    expect(statusOf({ ...programme, startedAt: null }, [])).toBe("idle");
    expect(started({ ...programme, paused: true, skipped: 3 }, 9)).toEqual({ ...programme, startedAt: 9 });
  });

  it("places a session in its week", () => {
    expect(sessionAt(programme, 0)).toEqual({ week: 1, day: 1, templateId: "a", load: 100 });
    expect(sessionAt(programme, 3)).toEqual({ week: 2, day: 2, templateId: "b", load: 102.5 });
  });

  it("raises the weights of the week in the unit of the lifter", () => {
    const template = {
      exercises: [{ sets: [{ weight: 100 }, { weight: null }] }],
    } as unknown as Template;
    expect(scaled(template, 100, "kg")).toBe(template);
    expect(scaled(template, 102.5, "kg").exercises[0]!.sets.map((set) => set.weight)).toEqual([102.5, null]);
    expect(scaled(template, 102.5, "lb").exercises[0]!.sets[0]!.weight).toBeCloseTo(toKg(226, "lb"), 6);
  });

  it("copies every ready-made plan into own templates", () => {
    const known = new Set(CATALOGUE.map((exercise) => exercise.id));
    for (const plan of READY_PLANS) {
      const { programme: copy, templates } = adopt(plan, "Plan");
      expect(templates.map((template) => template.id)).toEqual(copy.sessions);
      expect(templates.every((template) => template.folder === "Plan")).toBe(true);
      const ids = templates.flatMap((template) => template.exercises.map((entry) => entry.exerciseId));
      expect(ids.filter((id) => !known.has(id))).toEqual([]);
    }
  });

  it("is part of the backup", () => {
    const data = {
      settings: DEFAULT_SETTINGS,
      workouts: [],
      templates: [],
      customExercises: [],
      body: [],
      programmes: [programme],
    };
    const restored = readBackup(writeBackup(data, 1));
    expect(restored.programmes).toEqual([programme]);
    expect(mergeData({ ...data, programmes: [] }, restored).programmes).toEqual([programme]);
    const { programmes: _programmes, ...old } = data;
    const text = JSON.stringify({ app: "gym-tracker", version: 2, exportedAt: 1, ...old });
    expect(readBackup(text).programmes).toEqual([]);
  });

  it("loads restore points taken before there were programmes", () => {
    const store = createAppStore();
    const old = { settings: DEFAULT_SETTINGS, workouts: [], templates: [], customExercises: [], body: [] };
    dataLoaded(old as unknown as Parameters<typeof dataLoaded>[0]).forEach((action) => store.dispatch(action));
    expect(store.getState().programmes).toEqual({});
  });
});
