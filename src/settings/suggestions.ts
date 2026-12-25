import { WEIGHT_STEPS } from "../data/progression";
import { MUSCLES, type Equipment } from "../data/muscles";
import { de } from "../i18n/de";
import { en } from "../i18n/en";
import { AUTO, count, DEFAULT, defineSection, exclude, numberPerKey, toggle } from "./define";

const STEP_EQUIPMENT: Equipment[] = ["barbell", "dumbbell", "machine", "cable", "smith", "kettlebell", "plate"];

export const suggestions = defineSection(
  "suggestions",
  { en: "Suggestions", de: "Vorschläge" },
  {
    suggestions: toggle({ en: "Suggest weight and reps", de: "Gewicht und Wdh vorschlagen" }, true),
    deloadEvery: count({ en: "Deload after weeks", de: "Deload nach Wochen" }, { en: "Off", de: "Aus" }),
    /** Fixed target range; 0 lets the app pick one from the last sets. */
    repMin: count({ en: "Reps from", de: "Wdh von" }, AUTO, { advanced: true }),
    repMax: count({ en: "Reps to", de: "Wdh bis" }, AUTO, { advanced: true }),
    /** Muscles an injury rules out; stores the ones switched off. */
    excludedMuscles: exclude(
      MUSCLES,
      (muscle) => ({ en: `Train ${en.muscles[muscle]}`, de: `${de.muscles[muscle]} trainieren` }),
      { advanced: true },
    ),
    /** Own weight steps, in the chosen unit. */
    steps: numberPerKey(STEP_EQUIPMENT, {
      label: (equipment) => ({ en: `Step: ${en.equipment[equipment]}`, de: `Schritt: ${de.equipment[equipment]}` }),
      number: "decimal",
      fallback: DEFAULT,
      shown: (equipment, all) => WEIGHT_STEPS[equipment][all["unit"] === "lb" ? "lb" : "kg"],
      advanced: true,
    }),
  },
);
