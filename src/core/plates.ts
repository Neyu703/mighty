/** Which plates go on a bar. All weights are in the unit the plates come in. */
import { BARS, PLATE_SIZES, type BarEquipment } from "../data/plates";
import type { Equipment } from "../data/muscles";
import type { WeightUnit } from "./types";

export interface Loading {
  bar: number;
  /** Available plate sizes, heaviest first; any number of each. */
  plates: number[];
}

export interface Loaded {
  /** The plates of one side, heaviest first. */
  perSide: number[];
  /** What is on the bar then, the bar included: the target or the closest weight below it. */
  total: number;
}

/** Identifies a plate size in the settings. */
export const plateId = (unit: WeightUnit, size: number): string => `${unit}:${size}`;

/** @returns null for equipment that takes no plates */
export function loadingFor(
  equipment: Equipment,
  unit: WeightUnit,
  bars: Partial<Record<BarEquipment, number>>,
  off: string[],
): Loading | null {
  if (!Object.hasOwn(BARS, equipment)) {
    return null;
  }
  const own = equipment as BarEquipment;
  return {
    bar: bars[own] ?? BARS[own][unit],
    plates: PLATE_SIZES[unit].filter((size) => !off.includes(plateId(unit, size))),
  };
}

const cents = (value: number) => Math.round(value * 100);

/** How big a plate looks: diameter and thickness relative to the largest plate of its unit. */
export function plateShape(size: number, unit: WeightUnit): { diameter: number; width: number } {
  const share = size / PLATE_SIZES[unit][0]!;
  return { diameter: 0.4 + 0.6 * share, width: 0.45 + 0.55 * share };
}

/** For every reachable weight of one side, the last plate of the smallest stack that makes it. */
function stacks(plates: number[], limit: number): Map<number, number> {
  const count = new Map([[0, 0]]);
  const last = new Map([[0, 0]]);
  const sizes = plates.map(cents);
  for (let amount = 1; amount <= limit; amount++) {
    for (const size of sizes) {
      const before = count.get(amount - size);
      if (before !== undefined && before + 1 < (count.get(amount) ?? Number.POSITIVE_INFINITY)) {
        count.set(amount, before + 1);
        last.set(amount, size);
      }
    }
  }
  return last;
}

const sideOf = (total: number, bar: number) => Math.max(0, Math.floor((cents(total) - cents(bar)) / 2));

/** The fewest plates per side for a target, never more than the target. */
export function load(total: number, { bar, plates }: Loading): Loaded {
  const side = sideOf(total, bar);
  const last = stacks(plates, side);
  let amount = side;
  while (!last.has(amount)) {
    amount--;
  }
  const perSide: number[] = [];
  for (let rest = amount; rest > 0; rest -= last.get(rest)!) {
    perSide.push(last.get(rest)! / 100);
  }
  return { perSide: perSide.sort((first, second) => second - first), total: (cents(bar) + 2 * amount) / 100 };
}

/** The closest loadable weight that is not above the target; the empty bar at the least. */
export const atMost = (target: number, loading: Loading): number => load(target, loading).total;

/** The closest loadable weight that is not below the target; the target itself without any plates. */
export function atLeast(target: number, loading: Loading): number {
  const { bar, plates } = loading;
  if (target <= bar) {
    return bar;
  }
  if (plates.length === 0) {
    return target;
  }
  const side = Math.ceil((cents(target) - cents(bar)) / 2);
  const last = stacks(plates, side + cents(Math.max(...plates)));
  let amount = side;
  while (!last.has(amount)) {
    amount++;
  }
  return (cents(bar) + 2 * amount) / 100;
}
