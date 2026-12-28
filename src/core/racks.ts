/** The weights that really exist in a gym: its dumbbells, and the stack of each machine. */
import { MEASUREMENTS } from "../data/measurements";
import type { Equipment } from "../data/muscles";
import { WEIGHT_STEPS } from "../data/progression";
import { loadingFor, type Supply } from "./plates";
import type { Settings } from "./settings";
import type { Exercise, WeightUnit } from "./types";
import { fromKg, toKg } from "./units";

export interface Rack {
  /** The unit printed on the weights. */
  unit: WeightUnit;
  /** Lightest first. */
  weights: number[];
}

/** By equipment, or by exercise id for one machine. */
export type Racks = Record<string, Rack>;

/** One set of these is shared by all exercises. */
const SHARED: Equipment[] = ["dumbbell", "kettlebell"];
/** Every machine has its own stack; a list for the equipment stands in where one has none. */
const STACKED: Equipment[] = ["cable", "machine"];
/** Equipment a gym can list as a whole. */
export const RACK_EQUIPMENT: Equipment[] = [...SHARED, ...STACKED];

const HEAVIEST = 1000;
const MOST = 200;

/** @returns the key an exercise keeps its list under, or null for one that uses plates or no weight */
export function rackKey({ id, equipment, measurement }: Exercise): string | null {
  if (!MEASUREMENTS[measurement].fields.some((field) => field === "weight")) {
    return null;
  }
  return SHARED.includes(equipment) ? equipment : STACKED.includes(equipment) ? id : null;
}

const cleaned = (weights: number[]): number[] =>
  [...new Set(weights.map((weight) => Math.round(weight * 100) / 100))]
    .filter((weight) => weight > 0 && weight <= HEAVIEST)
    .sort((first, second) => first - second)
    .slice(0, MOST);

/** Splits at everything that is not a decimal comma. */
function tokens(text: string): string[] {
  const plain = text
    .replace(/kg|lbs?/gi, " ")
    .replace(/\s*[-–]\s*/g, "-")
    .replace(/\s*\/\s*/g, "/")
    .replace(/,\s/g, " ");
  // With a decimal point around, or several in one go, commas only separate
  const points = plain.includes(".");
  return plain
    .split(/[\s;·]+/)
    .flatMap((token) => {
      const several = !token.includes("-") && (points || token.split(",").length > 2);
      return several ? token.split(",") : [token];
    })
    .map((token) => token.replaceAll(",", ".").replace(/\.$/, ""))
    .filter((token) => token !== "");
}

/**
 * Reads a typed or pasted list such as "5, 11.3, 18.1"; "2-30/2" stands for every 2 from 2 to 30.
 * @returns the weights, and the parts that make no sense
 */
export function readWeights(text: string): { weights: number[]; unknown: string[] } {
  const weights: number[] = [];
  const unknown: string[] = [];
  for (const token of tokens(text)) {
    const range = /^(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/.exec(token);
    const [from, to, step] = (range ?? []).slice(1).map(Number);
    if (step && (to! - from!) / step <= MOST) {
      for (let count = 0; from! + count * step <= to! + 1e-6; count++) {
        weights.push(from! + count * step);
      }
    } else if (/^\d+(\.\d+)?$/.test(token)) {
      weights.push(Number(token));
    } else {
      unknown.push(token);
    }
  }
  return { weights: cleaned(weights), unknown };
}

/** An empty list removes it. */
export function withRack(racks: Racks, key: string, rack: Rack): Racks {
  const { [key]: _removed, ...others } = racks;
  return rack.weights.length > 0 ? { ...others, [key]: rack } : others;
}

/** Drops whatever is not a usable list. */
export function parseRacks(stored: unknown): Racks | undefined {
  if (typeof stored !== "object" || stored === null || Array.isArray(stored)) {
    return undefined;
  }
  return Object.fromEntries(
    Object.entries(stored as Record<string, Partial<Rack> | null>).flatMap(([key, rack]) => {
      const weights = Array.isArray(rack?.weights) ? cleaned(rack.weights.filter(Number.isFinite)) : [];
      return weights.length > 0 ? [[key, { unit: rack!.unit === "lb" ? "lb" : "kg", weights }] as const] : [];
    }),
  );
}

type Equipped = Pick<Settings, "racks" | "bars" | "platesOff" | "unit">;

/** The weights an exercise can have in the active gym, in the unit it is logged in. */
export interface Loads {
  /** Smallest step of the equipment, used where any multiple exists. */
  step: number;
  loading: Supply | null;
}

/**
 * What an exercise can be loaded with in the active gym.
 * @param unit the one the exercise is logged in; a list in the other one is converted
 * @returns null when any multiple of the weight step will do
 */
export function supplyFor(exercise: Exercise, unit: WeightUnit, settings: Equipped): Supply | null {
  const { racks, bars, platesOff } = settings;
  const key = rackKey(exercise);
  const rack = key === null ? undefined : (racks[key] ?? racks[exercise.equipment]);
  if (rack) {
    return { weights: rack.weights.map((weight) => fromKg(toKg(weight, rack.unit), unit)) };
  }
  // Own bar weights are entered in the unit of the app and mean nothing in the other one
  return loadingFor(exercise.equipment, unit, unit === settings.unit ? bars : {}, platesOff);
}

/** @param unit the one the exercise is logged in */
export function loadsOf(exercise: Exercise, unit: WeightUnit, settings: Equipped & Pick<Settings, "steps">): Loads {
  // Own steps are entered in the unit of the app as well
  const own = unit === settings.unit ? settings.steps[exercise.equipment] : undefined;
  return {
    step: own ?? WEIGHT_STEPS[exercise.equipment][unit],
    loading: supplyFor(exercise, unit, settings),
  };
}
