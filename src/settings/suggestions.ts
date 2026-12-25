import { SCHEMES, WEIGHT_STEPS, type Scheme } from "../data/progression";
import { MUSCLES, type Equipment } from "../data/muscles";
import { de } from "../i18n/de";
import { en } from "../i18n/en";
import { AUTO, choice, count, DEFAULT, defineSection, exclude, hidden, numberPerKey, toggle } from "./define";

const STEP_EQUIPMENT: Equipment[] = ["barbell", "dumbbell", "machine", "cable", "smith", "kettlebell", "plate"];

export const SCHEME_LABELS: Record<Scheme, { en: string; de: string }> = {
  double: { en: "Double progression", de: "Doppelte Progression" },
  linear: { en: "Linear", de: "Linear" },
  effort: { en: "By effort", de: "Nach Anstrengung" },
  off: { en: "Off", de: "Aus" },
};

/** Exercises with their own scheme. */
export type Schemes = Record<string, Scheme>;

const parseSchemes = (stored: unknown): Schemes | undefined =>
  typeof stored === "object" && stored !== null
    ? (Object.fromEntries(Object.entries(stored).filter(([, scheme]) => SCHEMES.includes(scheme as Scheme))) as Schemes)
    : undefined;

/** No scheme goes back to the default. */
export function withScheme(schemes: Schemes, exerciseId: string, scheme: Scheme | null): Schemes {
  const { [exerciseId]: _removed, ...others } = schemes;
  return scheme ? { ...others, [exerciseId]: scheme } : others;
}

export const suggestions = defineSection(
  "suggestions",
  { en: "Suggestions", de: "Vorschläge" },
  {
    suggestions: toggle({ en: "Suggest weight and reps", de: "Gewicht und Wdh vorschlagen" }, true),
    scheme: choice({ en: "Progression", de: "Progression" }, "double", SCHEME_LABELS),
    schemes: hidden<Schemes>({}, parseSchemes),
    volumeFeedback: toggle({ en: "Ask how muscles felt", de: "Nach Muskelgefühl fragen" }, true),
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
