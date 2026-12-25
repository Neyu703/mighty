/** Quick calculators: one-rep max, heart rate zones and running. */
import { HEART_RATE_ZONES, RIEGEL_EXPONENT } from "../../data/health";
import { estimate1RM } from "../stats";
import { known } from "./composition";

const MAX_REPS = 30;

export function oneRepMax(weight: number, reps: number): { epley: number; brzycki: number; lombardi: number } | null {
  if (!known(weight) || !Number.isInteger(reps) || reps < 1 || reps > MAX_REPS) {
    return null;
  }
  return { epley: estimate1RM(weight, reps), brzycki: (weight * 36) / (37 - reps), lombardi: weight * reps ** 0.1 };
}

/** Maximum heart rate after Fox (220 − age). */
export const maxHeartRate = (age: number): number | null => (known(age) ? 220 - age : null);

/** Zones after Karvonen; without a resting rate they are shares of the maximum. */
export function heartRateZones(maximum: number, resting: number): [number, number][] {
  const rest = known(resting) ? resting : 0;
  const at = (percent: number) => Math.round(rest + (percent / 100) * (maximum - rest));
  return HEART_RATE_ZONES.map(([from, to]) => [at(from), at(to)]);
}

/** Time for another distance after Riegel. */
export const predictTime = (km: number, seconds: number, targetKm: number): number | null =>
  known(km, seconds) ? seconds * (targetKm / km) ** RIEGEL_EXPONENT : null;
