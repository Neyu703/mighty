export interface Tone {
  /** Hertz. */
  pitch: number;
  /** Seconds after the signal starts. */
  at: number;
  /** Seconds. */
  length: number;
}

/** Generated signals for the end of a rest, chosen to carry over gym noise. */
export const SOUNDS = {
  beeps: [
    { pitch: 880, at: 0, length: 0.18 },
    { pitch: 880, at: 0.22, length: 0.18 },
  ],
  bell: [{ pitch: 1320, at: 0, length: 1.2 }],
  rise: [
    { pitch: 660, at: 0, length: 0.15 },
    { pitch: 880, at: 0.16, length: 0.15 },
    { pitch: 1320, at: 0.32, length: 0.35 },
  ],
} satisfies Record<string, Tone[]>;

export type SoundId = keyof typeof SOUNDS;

/** One short tone for each of the last seconds. */
export const COUNTDOWN_TONE: Tone = { pitch: 660, at: 0, length: 0.08 };
export const COUNTDOWN_SECONDS = 3;

export const VOLUMES = { low: 0.15, normal: 0.4, loud: 1 };
export type VolumeId = keyof typeof VOLUMES;
