import type { Equipment } from "./muscles";
import type { WeightUnit } from "../core/types";

/** Plate sizes a gym can have, heaviest first. */
export const PLATE_SIZES: Record<WeightUnit, number[]> = {
  kg: [25, 20, 15, 10, 5, 2.5, 1.25],
  lb: [45, 35, 25, 10, 5, 2.5],
};

/** Equipment that takes plates on both sides, with the usual weight of the empty bar or sled. */
export const BARS = {
  barbell: { kg: 20, lb: 45 },
  ezBar: { kg: 10, lb: 25 },
  smith: { kg: 15, lb: 35 },
  plate: { kg: 0, lb: 0 },
} satisfies Partial<Record<Equipment, Record<WeightUnit, number>>>;

export type BarEquipment = keyof typeof BARS;

/** Bars whose weight can be changed in the settings. */
export const OWN_BARS: BarEquipment[] = ["barbell", "ezBar", "smith"];
