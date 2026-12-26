/** Body composition formulas. Metric input; anything missing is 0 and gives null instead of a wrong number. */
import { BMI_CLASSES, BODY_FAT_CLASSES, HEALTHY_BMI, IDEAL_BODY_FAT, IDEAL_WEIGHT, type Sex } from "../../data/health";
import { CM_PER_INCH } from "../../shared/number";

export interface BodyNumbers {
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  neckCm: number;
  waistCm: number;
  hipsCm: number;
  /** Measured body fat in %; replaces the estimates. */
  bodyFat: number;
}

export interface BodyReport {
  bmi: { value: number; category: (typeof BMI_CLASSES)[number][0] } | null;
  healthyKg: [number, number] | null;
  bodyFat: {
    percent: number;
    source: "measured" | "navy" | "bmi";
    category: (typeof BODY_FAT_CLASSES)["male"][number][0];
    idealPercent: number | null;
    fatKg: number;
    leanKg: number;
  } | null;
  idealKg: Record<keyof typeof IDEAL_WEIGHT, number> | null;
  /** Normalised to a height of 1.80 m. */
  ffmi: { value: number; normalised: number } | null;
  waistToHeight: number | null;
  waistToHip: number | null;
  /** Body surface area after Mosteller, m². */
  surface: number | null;
}

export const known = (...values: number[]): boolean => values.every((value) => Number.isFinite(value) && value > 0);

const classOf = <Name extends string>(classes: readonly (readonly [Name, number])[], value: number): Name =>
  classes.find(([, below]) => value < below)![0];

/** US Navy circumference method. */
function navy({ sex, heightCm, neckCm, waistCm, hipsCm }: BodyNumbers): number | null {
  const girth = sex === "male" ? waistCm - neckCm : waistCm + hipsCm - neckCm;
  if (!known(heightCm, neckCm, waistCm, girth) || (sex === "female" && !known(hipsCm))) {
    return null;
  }
  const density =
    sex === "male"
      ? 1.0324 - 0.19077 * Math.log10(girth) + 0.15456 * Math.log10(heightCm)
      : 1.29579 - 0.35004 * Math.log10(girth) + 0.221 * Math.log10(heightCm);
  return 495 / density - 450;
}

/** Jackson & Pollock, linear between the rows and flat outside the table. */
function idealFat(sex: Sex, age: number): number {
  const column = sex === "male" ? 1 : 2;
  const clamped = Math.min(Math.max(age, IDEAL_BODY_FAT[0]![0]), IDEAL_BODY_FAT.at(-1)![0]);
  const upper = Math.max(
    1,
    IDEAL_BODY_FAT.findIndex(([row]) => row >= clamped),
  );
  const low = IDEAL_BODY_FAT[upper - 1]!;
  const high = IDEAL_BODY_FAT[upper]!;
  return low[column] + ((clamped - low[0]) / (high[0] - low[0])) * (high[column] - low[column]);
}

function bodyFatOf(body: BodyNumbers, bmi: number | null): BodyReport["bodyFat"] {
  const { sex, age, weightKg } = body;
  // Deurenberg estimate from the BMI, the fallback without measurements
  const fromBmi = bmi !== null && known(age) ? 1.2 * bmi + 0.23 * age - (sex === "male" ? 16.2 : 5.4) : null;
  const candidates = [
    ["measured", body.bodyFat > 0 ? body.bodyFat : null],
    ["navy", navy(body)],
    ["bmi", fromBmi],
  ] as const;
  const [source, percent] = candidates.find(([, value]) => value !== null && value > 0) ?? ["bmi", null];
  if (percent === null || !known(weightKg)) {
    return null;
  }
  const fatKg = (weightKg * percent) / 100;
  return {
    percent,
    source,
    category: classOf(BODY_FAT_CLASSES[sex], percent),
    idealPercent: known(age) ? idealFat(sex, age) : null,
    fatKg,
    leanKg: weightKg - fatKg,
  };
}

export function bodyReport(body: BodyNumbers): BodyReport {
  const { sex, heightCm, weightKg, waistCm, hipsCm } = body;
  const metres = heightCm / 100;
  const bmi = known(weightKg, heightCm) ? weightKg / metres ** 2 : null;
  const bodyFat = bodyFatOf(body, bmi);
  const inches = heightCm / CM_PER_INCH - 60;
  let ffmi: BodyReport["ffmi"] = null;
  if (bodyFat && known(heightCm)) {
    const value = bodyFat.leanKg / metres ** 2;
    ffmi = { value, normalised: value + 6.1 * (1.8 - metres) };
  }
  return {
    bmi: bmi === null ? null : { value: bmi, category: classOf(BMI_CLASSES, bmi) },
    healthyKg: known(heightCm) ? [HEALTHY_BMI[0] * metres ** 2, HEALTHY_BMI[1] * metres ** 2] : null,
    bodyFat,
    idealKg: known(heightCm)
      ? (Object.fromEntries(
          Object.entries(IDEAL_WEIGHT).map(([name, rule]) => [name, rule[sex][0] + rule[sex][1] * inches]),
        ) as Record<keyof typeof IDEAL_WEIGHT, number>)
      : null,
    ffmi,
    waistToHeight: known(waistCm, heightCm) ? waistCm / heightCm : null,
    waistToHip: known(waistCm, hipsCm) ? waistCm / hipsCm : null,
    surface: known(weightKg, heightCm) ? Math.sqrt((weightKg * heightCm) / 3600) : null,
  };
}
