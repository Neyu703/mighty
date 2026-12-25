export const MUSCLES = [
  "chest",
  "shoulders",
  "triceps",
  "biceps",
  "forearms",
  "lats",
  "upperBack",
  "traps",
  "lowerBack",
  "abs",
  "quads",
  "hamstrings",
  "glutes",
  "adductors",
  "abductors",
  "calves",
] as const;

export type Muscle = (typeof MUSCLES)[number];

/** Muscles trained by an exercise. */
export interface MuscleUsage {
  primary: Muscle[];
  secondary: Muscle[];
}

export const EQUIPMENT = [
  "barbell",
  "dumbbell",
  "machine",
  "cable",
  "smith",
  "bodyweight",
  "kettlebell",
  "ezBar",
  "band",
  "plate",
  "other",
] as const;

export type Equipment = (typeof EQUIPMENT)[number];
