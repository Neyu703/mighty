import type { Muscle } from "../data/muscles";

/** Training groups of the anatomy model (glTF extras `group`) mapped to the app's muscles. */
const BY_GROUP: Record<string, Muscle> = {
  Chest: "chest",
  Serratus: "chest",
  Deltoids: "shoulders",
  "Rotator cuff": "shoulders",
  Triceps: "triceps",
  Biceps: "biceps",
  "Upper arms": "biceps",
  Forearms: "forearms",
  Lats: "lats",
  "Teres major": "lats",
  "Upper back": "upperBack",
  Trapezius: "traps",
  "Spinal extensors": "lowerBack",
  "Lower back": "lowerBack",
  Abdominals: "abs",
  Obliques: "abs",
  Quadriceps: "quads",
  Hamstrings: "hamstrings",
  Glutes: "glutes",
  Adductors: "adductors",
  Calves: "calves",
};

/** Single muscles that belong elsewhere than their model group suggests. */
const BY_KEY: Record<string, Muscle> = {
  gluteus_medius: "abductors",
  gluteus_minimus: "abductors",
  tensor_fasciae_latae: "abductors",
};

/** App muscle of one model muscle, or null when it is not tracked. */
export function muscleForModelMuscle(group: unknown, key: unknown): Muscle | null {
  return BY_KEY[String(key)] ?? BY_GROUP[String(group)] ?? null;
}
