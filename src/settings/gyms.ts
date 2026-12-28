import { GYM_NAME_LENGTH, type Gym } from "../core/gyms";
import { parseRacks, type Racks } from "../core/racks";
import { defineSection, hidden } from "./define";
import { plates } from "./plates";
import { suggestions } from "./suggestions";

function parseGym(value: unknown): Gym[] {
  const { id, name, bars, platesOff, steps, racks } = (value ?? {}) as Record<string, unknown>;
  if (typeof id !== "string" || typeof name !== "string") {
    return [];
  }
  return [
    {
      id,
      name: name.slice(0, GYM_NAME_LENGTH),
      bars: plates.fields.bars.parse(bars) ?? {},
      platesOff: plates.fields.platesOff.parse(platesOff) ?? [],
      steps: suggestions.fields.steps.parse(steps) ?? {},
      racks: parseRacks(racks) ?? {},
    },
  ];
}

/** No rows: gyms and their weights have their own dialogs. */
export const gyms = defineSection(
  "gyms",
  { en: "Gyms", de: "Studios" },
  {
    gyms: hidden<Gym[]>([], (stored) => (Array.isArray(stored) ? stored.flatMap(parseGym) : undefined)),
    /** Lists of the weights the active gym has. */
    racks: hidden<Racks>({}, parseRacks),
    gymId: hidden("", (stored) => (typeof stored === "string" ? stored : undefined)),
  },
);
