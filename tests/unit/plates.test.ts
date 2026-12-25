import { describe, expect, it } from "vitest";
import { atLeast, atMost, load, loadingFor, plateId, plateShape } from "../../src/core/plates";
import { DEFAULT_SETTINGS, SETTING_SECTIONS, upgradeSettings } from "../../src/core/settings";
import { suggest } from "../../src/core/suggest";
import { bench, set } from "./data";

const kg = loadingFor("barbell", "kg", {}, [])!;

describe("plates", () => {
  it("knows which equipment takes plates", () => {
    expect(loadingFor("dumbbell", "kg", {}, [])).toBeNull();
    expect(loadingFor("plate", "kg", {}, [])!.bar).toBe(0);
    expect(loadingFor("barbell", "lb", { barbell: 33 }, [plateId("lb", 45)])).toEqual({
      bar: 33,
      plates: [35, 25, 10, 5, 2.5],
    });
  });

  it("draws heavier plates larger, relative to the largest of the unit", () => {
    expect(plateShape(25, "kg")).toEqual({ diameter: 1, width: 1 });
    expect(plateShape(45, "lb")).toEqual({ diameter: 1, width: 1 });
    expect(plateShape(5, "kg").diameter).toBeCloseTo(0.52);
    expect(plateShape(5, "kg").width).toBeCloseTo(0.56);
  });

  it("uses the fewest plates per side", () => {
    expect(load(100, kg)).toEqual({ perSide: [25, 15], total: 100 });
    expect(load(72.5, kg)).toEqual({ perSide: [25, 1.25], total: 72.5 });
    expect(load(20, kg)).toEqual({ perSide: [], total: 20 });
    expect(load(5, kg)).toEqual({ perSide: [], total: 20 });
  });

  it("stays below a weight that cannot be loaded, also with an odd set of plates", () => {
    expect(load(81, kg).total).toBe(80);
    expect(load(80, { bar: 20, plates: [25, 20] })).toEqual({ perSide: [25], total: 70 });
    expect(load(100, { bar: 20, plates: [25, 20] })).toEqual({ perSide: [20, 20], total: 100 });
  });

  it("rounds both ways", () => {
    expect([atMost(73, kg), atLeast(73, kg)]).toEqual([72.5, 75]);
    expect(atLeast(10, kg)).toBe(20);
    expect(atLeast(73, { bar: 20, plates: [] })).toBe(73);
  });
});

describe("plate settings", () => {
  const rows = () => SETTING_SECTIONS.find((section) => section.id === "plates")!.fields;

  it("switches single plates off and on", () => {
    const field = rows()["platesOff"]!;
    const row = field.rows.find((item) => item.id === "kg:25")!;
    expect(row.read([], {})).toBe(true);
    const off = row.write([], false);
    expect(off).toEqual(["kg:25"]);
    expect(row.read(off, {})).toBe(false);
    expect(row.write(off, true)).toEqual([]);
    expect(field.parse(["kg:25", "nonsense"])).toEqual(["kg:25"]);
    expect(field.parse("kg:25")).toBeUndefined();
    expect(upgradeSettings({}).platesOff).toEqual(DEFAULT_SETTINGS.platesOff);
  });

  it("shows the usual bar weight of the unit", () => {
    const row = rows()["bars"]!.rows[0]!;
    expect([row.read({}, { unit: "kg" }), row.read({}, { unit: "lb" })]).toEqual([20, 45]);
  });
});

describe("suggestions with plates", () => {
  const ask = (weight: number, daysAgo: number, plates: number[]) =>
    suggest({
      exercise: bench,
      history: [{ workoutId: "w", workoutName: "w", startedAt: 0, sets: [set({ weight, reps: 12 })] }],
      unit: "kg",
      now: daysAgo * 86_400_000,
      loading: { bar: 20, plates },
    });

  it("only asks for weights that can be loaded", () => {
    expect(ask(80, 1, [25, 20, 10, 5])).toMatchObject({ weight: 90 });
    expect(ask(100, 90, [25, 20, 10, 5])).toMatchObject({ weight: 90 });
    expect(ask(105, 90, [25, 20])).toMatchObject({ weight: 70 });
  });
});
