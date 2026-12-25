/** A value that can be logged for one set. */
export type SetField = "weight" | "reps" | "distance" | "seconds";

interface MeasurementRule {
  /** Inputs shown per set, in display order. */
  fields: SetField[];
  /** Whether weight × reps counts towards training volume. */
  countsVolume: boolean;
}

export const MEASUREMENTS = {
  weightReps: { fields: ["weight", "reps"], countsVolume: true },
  reps: { fields: ["reps"], countsVolume: false },
  /** Body weight plus optional extra load; "weight" is the extra load only. */
  weightedBodyweight: { fields: ["weight", "reps"], countsVolume: true },
  /** "weight" is the counterweight of the machine, so less is better. */
  assisted: { fields: ["weight", "reps"], countsVolume: false },
  duration: { fields: ["seconds"], countsVolume: false },
  weightDuration: { fields: ["weight", "seconds"], countsVolume: false },
  distanceDuration: { fields: ["distance", "seconds"], countsVolume: false },
} satisfies Record<string, MeasurementRule>;

export type Measurement = keyof typeof MEASUREMENTS;
export const MEASUREMENT_IDS = Object.keys(MEASUREMENTS) as Measurement[];

export const SET_TYPES = ["normal", "warmup", "drop", "failure"] as const;
export type SetType = (typeof SET_TYPES)[number];

export const RPE_VALUES = [6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10] as const;
export const REST_CHOICES = [0, 30, 45, 60, 90, 120, 150, 180, 240, 300] as const;
