/** Generated sounds, so that no audio files have to be shipped. */
export const SOUND_IDS = ["beep", "bell", "buzz"] as const;
export type SoundId = (typeof SOUND_IDS)[number];

export interface Tone {
  wave: OscillatorType;
  frequency: number;
  /** Seconds after the start of the sound. */
  at: number;
  /** Seconds. */
  length: number;
}

export const SOUNDS: Record<SoundId, Tone[]> = {
  beep: [
    { wave: "sine", frequency: 880, at: 0, length: 0.18 },
    { wave: "sine", frequency: 880, at: 0.22, length: 0.18 },
  ],
  bell: [
    { wave: "triangle", frequency: 1318, at: 0, length: 0.9 },
    { wave: "sine", frequency: 1976, at: 0, length: 0.6 },
  ],
  buzz: [
    { wave: "square", frequency: 440, at: 0, length: 0.25 },
    { wave: "square", frequency: 440, at: 0.3, length: 0.25 },
    { wave: "square", frequency: 660, at: 0.6, length: 0.4 },
  ],
};

/** The short tick of each of the last seconds. */
export const TICK: Tone[] = [{ wave: "sine", frequency: 660, at: 0, length: 0.09 }];
export const COUNTDOWN_SECONDS = [3, 2, 1] as const;
