import { describe, expect, it } from "vitest";
import { alternativesTo } from "../../src/core/alternatives";
import { mergeData } from "../../src/core/backup";
import { allowedExercises, limitOf } from "../../src/core/limits";
import { mergeExercises } from "../../src/core/mergeExercises";
import { DEFAULT_SETTINGS, upgradeSettings } from "../../src/core/settings";
import type { AppData } from "../../src/core/types";
import { CATALOGUE } from "../../src/data/catalogue";

const byId = (id: string) => CATALOGUE.find((exercise) => exercise.id === id)!;
const bench = byId("bench-press-barbell");
const data = (excludedExercises: string[]): AppData => ({
  settings: { ...DEFAULT_SETTINGS, excludedExercises },
  workouts: [],
  templates: [],
  customExercises: [],
  body: [],
  programmes: [],
});

describe("off-limits exercises", () => {
  const none = { excludedExercises: [], excludedMuscles: [] };

  it("names the flag or the main muscle that rules an exercise out", () => {
    expect(limitOf(bench, none)).toBeNull();
    expect(limitOf(bench, { ...none, excludedExercises: [bench.id] })).toBe("exercise");
    expect(limitOf(bench, { ...none, excludedMuscles: ["chest"] })).toBe("chest");
    expect(limitOf(bench, { ...none, excludedMuscles: bench.secondary })).toBeNull();
    expect(allowedExercises([bench], { ...none, excludedMuscles: ["chest"] })).toEqual([]);
  });

  it("never offers them as a replacement", () => {
    const [closest] = alternativesTo(bench, CATALOGUE, []);
    const offered = alternativesTo(bench, CATALOGUE, [], { ...none, excludedExercises: [closest!.id] });
    expect(offered).not.toContain(closest);
    expect(alternativesTo(bench, CATALOGUE, [], { ...none, excludedMuscles: ["chest"] })).toEqual([]);
  });

  it("keeps the marks through backups, merges and stored values", () => {
    expect(mergeData(data(["a"]), data(["b", "a"])).settings.excludedExercises).toEqual(["a", "b"]);
    expect(upgradeSettings({ excludedMuscles: ["chest", "nose"] as never }).excludedMuscles).toEqual(["chest"]);
    const merged = mergeExercises(
      {
        workouts: [],
        templates: [],
        pinnedNotes: {},
        favouriteExercises: [],
        excludedExercises: ["old"],
        goals: {},
        exerciseUnits: {},
        cardioFields: {},
      },
      "old",
      "bench",
    );
    expect(merged.after.excludedExercises).toEqual(["bench"]);
    expect(merged.before.excludedExercises).toEqual(["old"]);
  });
});
