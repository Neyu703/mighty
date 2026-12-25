/**
 * What can be logged about the body. A new measurement is a line here and its name in the messages.
 */
interface BodyRule {
  /** How the value is written; weights are stored in kilograms. */
  unit: "weight";
}

export const BODY_METRICS = {
  weight: { unit: "weight" },
} satisfies Record<string, BodyRule>;

export type BodyKind = keyof typeof BODY_METRICS;
