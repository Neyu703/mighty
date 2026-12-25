import { GYM_NAME_LENGTH, type Gym } from "../core/gyms";
import { defineSection, hidden } from "./define";
import { plates } from "./plates";
import { suggestions } from "./suggestions";

function parseGym(value: unknown): Gym[] {
  const { id, name, bars, platesOff, steps } = (value ?? {}) as Record<string, unknown>;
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
    },
  ];
}

/** No rows: gyms have their own dialog. */
export const gyms = defineSection(
  "gyms",
  { en: "Gyms", de: "Studios" },
  {
    gyms: hidden<Gym[]>([], (stored) => (Array.isArray(stored) ? stored.flatMap(parseGym) : undefined)),
    gymId: hidden("", (stored) => (typeof stored === "string" ? stored : undefined)),
  },
);
