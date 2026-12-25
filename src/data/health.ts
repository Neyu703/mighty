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
