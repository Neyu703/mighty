import { describe, expect, it } from "vitest";
import { mergeData } from "../../src/core/backup";
import { listedExercises, toggledId } from "../../src/core/favourites";
import { DEFAULT_SETTINGS, upgradeSettings, type Settings } from "../../src/core/settings";
import type { AppData } from "../../src/core/types";
import { bench } from "./data";

const all = ["a", "b", "c"].map((id) => ({ ...bench, id }));
const ids = (list: { id: string }[]) => list.map((item) => item.id);
const data = (changes: Partial<Settings>): AppData => ({
  settings: { ...DEFAULT_SETTINGS, ...changes },
  workouts: [],
  templates: [],
  customExercises: [],
  body: [],
  programmes: [],
});

describe("favourite and hidden exercises", () => {
  it("lists favourites first and leaves hidden ones out", () => {
    const listed = listedExercises(all, ["c"], ["b"], false);
    expect([ids(listed.favourites), ids(listed.others)]).toEqual([["c"], ["a"]]);
    expect(ids(listedExercises(all, [], ["b"], true).others)).toEqual(["a", "b", "c"]);
    expect(toggledId(toggledId(["a"], "b"), "a")).toEqual(["b"]);
  });

  it("survive a backup, together with what is already there", () => {
    const merged = mergeData(
      data({ favouriteExercises: ["a"], hiddenExercises: ["x"] }),
      data({ favouriteExercises: ["b", "a"] }),
    );
    expect([merged.settings.favouriteExercises, merged.settings.hiddenExercises]).toEqual([["a", "b"], ["x"]]);
    expect(upgradeSettings({ favouriteExercises: [1, "a"] as unknown as string[] }).favouriteExercises).toEqual(["a"]);
    expect(upgradeSettings({ hiddenExercises: "a" as unknown as string[] }).hiddenExercises).toEqual([]);
  });
});
