/** Reference tables of the body and training calculators. */
export type Sex = "male" | "female";

/** WHO adult classes: name and upper bound (exclusive). */
export const BMI_CLASSES = [
  ["underweight", 18.5],
  ["normal", 25],
  ["overweight", 30],
  ["obese", Infinity],
] as const;

export const HEALTHY_BMI = [18.5, 25] as const;

/**
 * Weekly steps of the weight plan. The key is what is stored, in kilograms; the value is the step offered
 * in its place when weights are shown in pounds.
 */
export const WEEKLY_PACES_LB = { "0.25": 0.5, "0.5": 1, "0.75": 1.5, "1": 2 } as const;
export type WeeklyPace = keyof typeof WEEKLY_PACES_LB;

/** American Council on Exercise classes, upper bound (exclusive) in %. */
export const BODY_FAT_CLASSES = {
  male: [
    ["essential", 6],
    ["athletes", 14],
    ["fitness", 18],
    ["average", 25],
    ["obese", Infinity],
  ],
  female: [
    ["essential", 14],
    ["athletes", 21],
    ["fitness", 25],
    ["average", 32],
    ["obese", Infinity],
  ],
} as const;

/** Ideal body fat after Jackson & Pollock: age, men, women. */
export const IDEAL_BODY_FAT: readonly (readonly [number, number, number])[] = [
  [20, 8.5, 17.7],
  [25, 10.5, 18.4],
  [30, 12.7, 19.3],
  [35, 13.7, 21.5],
  [40, 15.3, 22.2],
  [45, 16.4, 22.9],
  [50, 18.9, 25.2],
  [55, 20.9, 26.3],
];

/** Kilograms at five feet and per further inch. */
export const IDEAL_WEIGHT = {
  robinson: { male: [52, 1.9], female: [49, 1.7] },
  miller: { male: [56.2, 1.41], female: [53.1, 1.36] },
  devine: { male: [50, 2.3], female: [45.5, 2.3] },
  hamwi: { male: [48, 2.7], female: [45.5, 2.2] },
} as const;

/** Factors on the resting energy, by how active the week is. */
export const ACTIVITY_FACTORS = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.465,
  active: 1.55,
  veryActive: 1.725,
  extreme: 1.9,
} as const;
export type Activity = keyof typeof ACTIVITY_FACTORS;

export const KCAL_PER_KG = 7700;
export const KJ_PER_KCAL = 4.184;
/** Weekly weight changes the calorie table lists, kg. */
export const WEEKLY_CHANGES = [-1, -0.5, -0.25, 0, 0.25, 0.5] as const;

/** Below this many kcal a day a plan gets a warning. */
export const MIN_DAILY_KCAL = { male: 1500, female: 1200 } as const;

/** Zones in % of the heart rate reserve. */
export const HEART_RATE_ZONES: readonly (readonly [number, number])[] = [
  [50, 60],
  [60, 70],
  [70, 80],
  [80, 90],
  [90, 100],
];
export const RACE_DISTANCES = [5, 10, 21.0975, 42.195] as const;
export const RIEGEL_EXPONENT = 1.06;
