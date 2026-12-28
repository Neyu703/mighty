import { describe, expect, it } from "vitest";
import { mergeData } from "../../src/core/backup";
import { addGym, removeGym, renameGym, switchGym, type GymSettings } from "../../src/core/gyms";
import { DEFAULT_SETTINGS, upgradeSettings, type Settings } from "../../src/core/settings";
import { suggest } from "../../src/core/suggest";
import { bench, set } from "./data";

const apply = (settings: Settings, changes: Partial<GymSettings>): Settings => ({ ...settings, ...changes });
const home = { id: "home", name: "Home" };
const first = { id: "first", name: "My gym" };
const two = apply(apply(DEFAULT_SETTINGS, { platesOff: ["kg:25"] }), {});
const added = apply(two, addGym(two, home, first));

describe("gym profiles", () => {
  it("turns the current equipment into the first profile", () => {
    expect(added.gyms.map((gym) => [gym.id, gym.platesOff])).toEqual([
      ["first", ["kg:25"]],
      ["home", ["kg:25"]],
    ]);
    expect(added.gymId).toBe("home");
    const third = apply(added, addGym(added, { id: "c", name: "C" }, first));
    expect(third.gyms.map((gym) => gym.id)).toEqual(["first", "home", "c"]);
  });

  it("keeps the equipment of each gym through switching", () => {
    const atHome = apply(added, { platesOff: ["kg:20"], steps: { dumbbell: 4 }, bars: { barbell: 15 } });
    const back = apply(atHome, switchGym(atHome, "first"));
    expect([back.platesOff, back.steps, back.bars]).toEqual([["kg:25"], {}, {}]);
    const again = apply(back, switchGym(back, "home"));
    expect([again.platesOff, again.steps, again.bars]).toEqual([["kg:20"], { dumbbell: 4 }, { barbell: 15 }]);
    expect(switchGym(again, "nowhere")).toEqual({});
  });

  it("renames and removes, moving on when the active one goes", () => {
    expect(apply(added, renameGym(added, "home", "Cellar")).gyms[1]!.name).toBe("Cellar");
    const atHome = apply(added, { platesOff: [] });
    expect(apply(atHome, removeGym(atHome, "first"))).toMatchObject({ gymId: "home", platesOff: [] });
    const moved = apply(atHome, removeGym(atHome, "home"));
    expect(moved).toMatchObject({ gymId: "first", platesOff: ["kg:25"] });
    expect(apply(moved, removeGym(moved, "first"))).toMatchObject({ gymId: "", gyms: [] });
  });

  it("drops unusable stored profiles and values", () => {
    const stored = { gyms: [null, { id: "a" }, { id: "b", name: "x".repeat(40), bars: 3, platesOff: "no" }], gymId: 4 };
    const settings = upgradeSettings(stored as unknown as Partial<Settings>);
    expect(settings.gyms).toEqual([{ id: "b", name: "x".repeat(30), bars: {}, platesOff: [], steps: {}, racks: {} }]);
    expect(settings.gymId).toBe("");
    expect(upgradeSettings({ gyms: "none" } as unknown as Partial<Settings>).gyms).toEqual([]);
  });

  it("keeps the gyms of both sides when a backup is restored", () => {
    const data = { settings: added, workouts: [], templates: [], customExercises: [], body: [], programmes: [] };
    const other = apply(DEFAULT_SETTINGS, addGym(DEFAULT_SETTINGS, { id: "x", name: "X" }, { id: "y", name: "Y" }));
    expect(mergeData(data, { ...data, settings: other }).settings.gyms.map((gym) => gym.id)).toEqual([
      "first",
      "home",
      "y",
      "x",
    ]);
  });
});

describe("suggestions in another gym", () => {
  const ask = (weight: number, bar: number) =>
    suggest({
      exercise: bench,
      history: [{ workoutId: "w", workoutName: "w", startedAt: 0, sets: [set({ weight, reps: 9 })] }],
      unit: "kg",
      now: 86_400_000,
      loading: { bar, plates: [20, 10] },
    });

  it("lowers a repeated load to one that can be made there", () => {
    expect(ask(72.5, 20)).toMatchObject({ weight: 60, reps: 10 });
    expect(ask(60, 20)).toMatchObject({ weight: 60 });
    expect(ask(10, 20)).toMatchObject({ weight: 10 });
  });
});
