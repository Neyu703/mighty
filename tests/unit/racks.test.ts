import { describe, expect, it } from "vitest";
import { addGym, switchGym } from "../../src/core/gyms";
import { atLeast, atMost, lightest, neighbour } from "../../src/core/plates";
import { loadsOf, parseRacks, RACK_EQUIPMENT, rackKey, readWeights, supplyFor, withRack } from "../../src/core/racks";
import { DEFAULT_SETTINGS, upgradeSettings, type Settings } from "../../src/core/settings";
import { suggest, type SuggestInput } from "../../src/core/suggest";
import { dropWeight } from "../../src/core/suggest/load";
import { percentWeight } from "../../src/core/trainingMax";
import type { Exercise, SetEntry } from "../../src/core/types";
import { warmupSets } from "../../src/core/warmup";
import { CATALOGUE } from "../../src/data/catalogue";
import { bench, set } from "./data";

const machine: Exercise = { ...bench, id: "press", name: "Chest Press (Machine)", equipment: "machine" };
const dumbbell: Exercise = { ...bench, id: "curl", name: "Curl", equipment: "dumbbell" };
const dips: Exercise = { ...machine, id: "dips", measurement: "assisted" };
const odd = [5, 11.3, 18.1, 25, 31.8];
const kg = (weights: number[]) => ({ unit: "kg" as const, weights });
const gym = (racks: Settings["racks"]): Settings => ({ ...DEFAULT_SETTINGS, racks });

describe("reading a list of weights", () => {
  it.each([
    ["5, 11.3, 18.1", [5, 11.3, 18.1]],
    ["5,11.3,18.1", [5, 11.3, 18.1]],
    ["5, 11,3, 18,1", [5, 11.3, 18.1]],
    ["5; 11,3; 18,1", [5, 11.3, 18.1]],
    ["5,10,15", [5, 10, 15]],
    ["20 kg\n10 kg\n10kg", [10, 20]],
    ["2 - 10 / 2, 12.5", [2, 4, 6, 8, 10, 12.5]],
    ["2,5–10/2,5", [2.5, 5, 7.5, 10]],
    ["0, 5, 5000", [5]],
    ["", []],
  ])("understands %s", (text, weights) => {
    expect(readWeights(text)).toEqual({ weights, unknown: [] });
  });

  it("names what makes no sense", () => {
    expect(readWeights("5 abc 10-20 1-900/1 1-5/0")).toEqual({
      weights: [5],
      unknown: ["abc", "10-20", "1-900/1", "1-5/0"],
    });
  });
});

describe("the lists of a gym", () => {
  it("are shared by dumbbells, one per machine, and none where plates go on", () => {
    expect([dumbbell, machine, bench].map(rackKey)).toEqual(["dumbbell", "press", null]);
    expect(rackKey({ ...machine, measurement: "duration" })).toBeNull();
    // Both kinds of keys live side by side
    expect(CATALOGUE.filter(({ id }) => (RACK_EQUIPMENT as string[]).includes(id))).toEqual([]);
  });

  it("can be changed and removed", () => {
    const racks = withRack({ dumbbell: kg([2]) }, "press", kg(odd));
    expect(racks).toEqual({ dumbbell: kg([2]), press: kg(odd) });
    expect(withRack(racks, "press", kg([]))).toEqual({ dumbbell: kg([2]) });
  });

  it("belong to the gym and start as a copy", () => {
    const first = gym({ press: kg(odd) });
    const added = { ...first, ...addGym(first, { id: "b", name: "B" }, { id: "a", name: "A" }) };
    const changed = { ...added, racks: { press: kg([10, 20]) } };
    const back = { ...changed, ...switchGym(changed, "a") };
    expect(back.racks).toEqual({ press: kg(odd) });
    expect({ ...back, ...switchGym(back, "b") }.racks).toEqual({ press: kg([10, 20]) });
  });

  it("survive storing, without unusable parts", () => {
    const stored = {
      press: { unit: "lb", weights: [20, 10, 10, "x", -1] },
      curl: { weights: [5] },
      empty: { weights: [] },
      none: null,
      text: { weights: "5" },
    };
    const racks = { press: { unit: "lb", weights: [10, 20] }, curl: kg([5]) };
    expect(parseRacks(stored)).toEqual(racks);
    expect([null, [], 3].map(parseRacks)).toEqual([undefined, undefined, undefined]);
    const gyms = [{ id: "a", name: "A", racks: stored }];
    expect(upgradeSettings({ racks: stored, gyms } as unknown as Partial<Settings>)).toMatchObject({
      racks,
      gyms: [{ racks }],
    });
  });

  it("apply to the machine first, then to its kind", () => {
    const settings = gym({ press: kg(odd), machine: kg([10, 20]) });
    expect(supplyFor(machine, "kg", settings)).toEqual({ weights: odd });
    expect(supplyFor(dips, "kg", settings)).toEqual({ weights: [10, 20] });
    expect(supplyFor(machine, "lb", gym({ press: kg([5, 10]) }))).toEqual({ weights: [11.02, 22.05] });
    expect(supplyFor(machine, "kg", DEFAULT_SETTINGS)).toBeNull();
  });

  it("leave bars alone, whose own weight only counts in the unit of the app", () => {
    const settings = { ...gym({}), bars: { barbell: 15 } };
    expect(supplyFor(bench, "kg", settings)).toMatchObject({ bar: 15 });
    expect(supplyFor(bench, "lb", settings)).toMatchObject({ bar: 45 });
  });
});

describe("picking from a list", () => {
  const stock = { weights: odd };

  it("finds the closest one on either side", () => {
    expect([20, 18.1, 3].map((target) => atMost(target, stock))).toEqual([18.1, 18.1, 5]);
    expect([20, 18.1, 99].map((target) => atLeast(target, stock))).toEqual([25, 18.1, 31.8]);
    expect(lightest(stock)).toBe(5);
  });

  it("goes one on or back until the end", () => {
    expect([neighbour(18.1, stock, 1), neighbour(20, stock, -1)]).toEqual([25, 18.1]);
    expect([neighbour(31.8, stock, 1), neighbour(5, stock, -1)]).toEqual([null, null]);
  });

  it("rounds percentages and warm-ups to it", () => {
    const input = { unit: "kg", step: 5, loading: stock } as const;
    expect(percentWeight({ ...input, max: 30, percent: 80 })).toBe(18.1);
    const ramp = warmupSets({ ...input, working: 31.8 }).map((item) => item.weight);
    expect(ramp.length).toBeGreaterThan(0);
    expect(ramp.every((weight) => odd.includes(weight))).toBe(true);
  });

  it("offers a drop set only what is there", () => {
    const drop = (weight: number, exercise = machine) => {
      const sets: SetEntry[] = [set({ weight }), set({ weight })];
      return dropWeight({ sets, setId: sets[1]!.id, percent: 80, exercise, unit: "kg", loading: stock });
    };
    expect([drop(31.8), drop(25), drop(5)]).toEqual([25, 18.1, null]);
    // Assisted: more help, as long as there is more
    expect([drop(18.1, dips), drop(31.8, dips)]).toEqual([25, null]);
  });
});

describe("suggestions from a list", () => {
  const ask = (weight: number, reps: number, changes: Partial<SuggestInput> = {}, rpe: number | null = null) =>
    suggest({
      exercise: machine,
      history: [{ workoutId: "w", workoutName: "w", startedAt: 0, sets: [set({ weight, reps, rpe })] }],
      unit: "kg",
      now: 86_400_000,
      range: [8, 12],
      loading: { weights: odd },
      ...changes,
    });

  it("take the next weight there is", () => {
    expect(ask(11.3, 12)).toMatchObject({ weight: 18.1, reps: 8, reason: { kind: "moreWeight" } });
    expect(ask(18.1, 12, { exercise: dips })).toMatchObject({ weight: 11.3, reason: { kind: "lessAssistance" } });
  });

  it("go on with reps at the end of the stack", () => {
    expect(ask(31.8, 12)).toMatchObject({ weight: 31.8, reps: 13, reason: { kind: "moreReps", top: 13 } });
    expect(ask(31.8, 12, { scheme: "linear" })).toMatchObject({ weight: 31.8, reason: { kind: "repeat" } });
    expect(ask(31.8, 9, { scheme: "effort" }, 6)).toMatchObject({ weight: 31.8, reps: 10 });
  });

  it("never name a weight of another gym", () => {
    expect(ask(20, 9)).toMatchObject({ weight: 18.1, reps: 10 });
    expect(ask(3, 9)).toMatchObject({ weight: 5 });
    expect(ask(20, 9, { exercise: dips })).toMatchObject({ weight: 25 });
    for (let weight = 1; weight < 40; weight += 0.5) {
      for (const scheme of ["double", "linear", "effort"] as const) {
        for (const changes of [{}, { exercise: dips }, { deload: 4 }, { now: 100 * 86_400_000 }]) {
          expect(odd).toContain(ask(weight, 12, { ...changes, scheme }, 7)!.weight);
        }
      }
    }
  });

  it("ease off to a lighter one, or to more help", () => {
    expect(ask(25, 9, { deload: 4 })).toMatchObject({ weight: 18.1 });
    expect(ask(18.1, 9, { deload: 4, exercise: dips })).toMatchObject({ weight: 25 });
  });
});

describe("the loads of an exercise", () => {
  const own = { ...gym({ press: kg(odd) }), steps: { barbell: 1.25 } };

  it("are the own step, or the usual one of the equipment", () => {
    expect(loadsOf(bench, "kg", own).step).toBe(1.25);
    expect(loadsOf(bench, "kg", gym({})).step).toBe(2.5);
  });

  it("leave out a step that was entered in the other unit", () => {
    expect(loadsOf(bench, "lb", own).step).toBe(5);
  });

  it("come with what the gym has", () => {
    expect(loadsOf(machine, "kg", own).loading).toEqual({ weights: odd });
    expect(loadsOf(bench, "kg", own).loading).toEqual(supplyFor(bench, "kg", own));
  });
});
