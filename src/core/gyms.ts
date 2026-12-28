/**
 * Gym profiles. The equipment settings (bars, plates, steps, lists of weights) always describe the active gym; switching
 * writes them back into its profile and loads the other one, so everything that reads them stays as is.
 */
import type { Equipment } from "../data/muscles";
import type { BarEquipment } from "../data/plates";
import type { Racks } from "./racks";

export interface Equipped {
  bars: Partial<Record<BarEquipment, number>>;
  platesOff: string[];
  steps: Partial<Record<Equipment, number>>;
  /** The weights there are, where any multiple of a step would be wrong. */
  racks: Racks;
}

export interface Gym extends Equipped {
  id: string;
  name: string;
}

export interface GymSettings extends Equipped {
  gyms: Gym[];
  /** The active profile; empty while there are none. */
  gymId: string;
}

export const GYM_NAME_LENGTH = 30;

const equipmentOf = ({ bars, platesOff, steps, racks }: Equipped): Equipped => ({
  bars,
  platesOff,
  steps,
  racks,
});

/** All profiles with the live equipment written into the active one. */
export function gymsOf(settings: GymSettings): Gym[] {
  return settings.gyms.map((gym) => (gym.id === settings.gymId ? { ...gym, ...equipmentOf(settings) } : gym));
}

/** @returns the changed settings, or nothing when there is no such gym */
export function switchGym(settings: GymSettings, id: string): Partial<GymSettings> {
  const gyms = gymsOf(settings);
  const next = gyms.find((gym) => gym.id === id);
  return next ? { gyms, gymId: id, ...equipmentOf(next) } : {};
}

/**
 * Adds a gym with the equipment of the current one and makes it active. The first time, the current
 * equipment becomes a profile of its own under `firstName`.
 */
export function addGym(
  settings: GymSettings,
  added: { id: string; name: string },
  first: { id: string; name: string },
): Partial<GymSettings> {
  const gyms = settings.gyms.length > 0 ? gymsOf(settings) : [{ ...first, ...equipmentOf(settings) }];
  return { gyms: [...gyms, { ...added, ...equipmentOf(settings) }], gymId: added.id };
}

export function renameGym(settings: GymSettings, id: string, name: string): Partial<GymSettings> {
  return { gyms: gymsOf(settings).map((gym) => (gym.id === id ? { ...gym, name } : gym)) };
}

/** Removes a gym; removing the active one switches to the first that is left. */
export function removeGym(settings: GymSettings, id: string): Partial<GymSettings> {
  const gyms = gymsOf(settings).filter((gym) => gym.id !== id);
  if (id !== settings.gymId) {
    return { gyms };
  }
  const next = gyms[0];
  return next ? { gyms, gymId: next.id, ...equipmentOf(next) } : { gyms, gymId: "" };
}
