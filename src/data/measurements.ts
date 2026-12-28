/** A value that can be logged for one set. */
/** What a machine display shows on top of distance and time; only logged where switched on. */
export const CARDIO_FIELDS = ["level", "incline", "calories"] as const;
export type CardioField = (typeof CARDIO_FIELDS)[number];

export type SetField = "weight" | "reps" | "distance" | "seconds" | CardioField;

interface MeasurementRule {
  /** Inputs shown per set, in display order. */
  fields: SetField[];
  /** Whether weight × reps counts towards training volume. */
  countsVolume: boolean;
  /** How the logged weight combines with the body weight: added, taken off, or (0) not at all. */
  bodyShare: 1 | -1 | 0;
}

export const MEASUREMENTS = {
  weightReps: { fields: ["weight", "reps"], countsVolume: true, bodyShare: 0 },
  reps: { fields: ["reps"], countsVolume: false, bodyShare: 0 },
  /** Body weight plus optional extra load; "weight" is the extra load only. */
  weightedBodyweight: { fields: ["weight", "reps"], countsVolume: true, bodyShare: 1 },
  /** "weight" is the counterweight of the machine, so less is better. */
  assisted: { fields: ["weight", "reps"], countsVolume: false, bodyShare: -1 },
  duration: { fields: ["seconds"], countsVolume: false, bodyShare: 0 },
  weightDuration: { fields: ["weight", "seconds"], countsVolume: false, bodyShare: 0 },
  distanceDuration: { fields: ["distance", "seconds"], countsVolume: false, bodyShare: 0 },
} satisfies Record<string, MeasurementRule>;

export type Measurement = keyof typeof MEASUREMENTS;
export const MEASUREMENT_IDS = Object.keys(MEASUREMENTS) as Measurement[];

export const SET_TYPES = ["normal", "warmup", "backoff", "drop", "failure", "partial", "myo"] as const;
export type SetType = (typeof SET_TYPES)[number];

export const RPE_VALUES = [6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10] as const;
export const REST_CHOICES = [0, 30, 45, 60, 90, 120, 150, 180, 240, 300] as const;
