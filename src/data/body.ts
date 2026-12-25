/**
 * What can be logged about the body. A new measurement is one line here: it gets its own chart, list
 * and place in the backup.
 */
interface BodyRule {
  /** Weights are stored in kilograms and shown in the chosen unit; the others are stored as shown. */
  unit: "weight" | "cm" | "%";
  label: { en: string; de: string };
}

export const BODY_METRICS = {
  weight: { unit: "weight", label: { en: "Body weight", de: "Körpergewicht" } },
  bodyFat: { unit: "%", label: { en: "Body fat", de: "Körperfett" } },
  neck: { unit: "cm", label: { en: "Neck", de: "Hals" } },
  shoulders: { unit: "cm", label: { en: "Shoulders", de: "Schultern" } },
  chest: { unit: "cm", label: { en: "Chest", de: "Brust" } },
  upperArm: { unit: "cm", label: { en: "Upper arm", de: "Oberarm" } },
  waist: { unit: "cm", label: { en: "Waist", de: "Taille" } },
  hips: { unit: "cm", label: { en: "Hips", de: "Hüfte" } },
  thigh: { unit: "cm", label: { en: "Thigh", de: "Oberschenkel" } },
  calf: { unit: "cm", label: { en: "Calf", de: "Wade" } },
} satisfies Record<string, BodyRule>;

export type BodyKind = keyof typeof BODY_METRICS;
export const BODY_KINDS = Object.keys(BODY_METRICS) as BodyKind[];
