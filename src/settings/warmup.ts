import { WARMUP_STEPS } from "../data/warmup";
import { DEFAULT, defineSection, exclude, numberPerKey } from "./define";

const IDS = WARMUP_STEPS.map((step) => step.id);
const rule = (id: string) => WARMUP_STEPS.find((step) => step.id === id)!;

export const warmup = defineSection(
  "warmup",
  { en: "Warm-up", de: "Aufwärmen" },
  {
    warmupPercents: numberPerKey(IDS, {
      label: (id) => ({ en: `Step ${id}: % of working weight`, de: `Stufe ${id}: % vom Arbeitsgewicht` }),
      number: "decimal",
      fallback: DEFAULT,
      shown: (id) => rule(id).percent,
      advanced: true,
    }),
    warmupReps: numberPerKey(IDS, {
      label: (id) => ({ en: `Step ${id}: reps`, de: `Stufe ${id}: Wdh` }),
      number: "decimal",
      fallback: DEFAULT,
      shown: (id) => rule(id).reps,
      advanced: true,
    }),
    warmupOff: exclude(IDS, (id) => ({ en: `Warm-up step ${id}`, de: `Aufwärmstufe ${id}` })),
  },
);
