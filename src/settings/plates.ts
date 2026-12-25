import type { WeightUnit } from "../core/types";
import { plateId } from "../core/plates";
import { BARS, OWN_BARS, PLATE_SIZES } from "../data/plates";
import { de } from "../i18n/de";
import { en } from "../i18n/en";
import { DEFAULT, defineSection, exclude, numberPerKey } from "./define";

const LABELS = new Map(
  (Object.keys(PLATE_SIZES) as WeightUnit[]).flatMap((unit) =>
    PLATE_SIZES[unit].map((size) => [plateId(unit, size), `${size} ${unit}`] as const),
  ),
);

export const plates = defineSection(
  "plates",
  { en: "Bars and plates", de: "Stangen und Scheiben" },
  {
    /** Weight of the empty bar, in the chosen unit. */
    bars: numberPerKey(OWN_BARS, {
      label: (bar) => ({ en: `Bar: ${en.equipment[bar]}`, de: `Stange: ${de.equipment[bar]}` }),
      number: "decimal",
      fallback: DEFAULT,
      shown: (bar, all) => BARS[bar][all["unit"] === "lb" ? "lb" : "kg"],
    }),
    /** Plate sizes the gym does not have. */
    platesOff: exclude(
      [...LABELS.keys()],
      (id) => ({ en: `Plate ${LABELS.get(id)}`, de: `Scheibe ${LABELS.get(id)}` }),
      { advanced: true },
    ),
  },
);
