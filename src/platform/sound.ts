import { COUNTDOWN_TONE, SOUNDS, VOLUMES, type SoundId, type Tone, type VolumeId } from "../data/sounds";

let context: AudioContext | null = null;

/** iOS only plays audio after a user gesture, so call this from a tap before the sound is needed. */
export function unlockSound(): void {
  try {
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (session) {
      // "transient" mixes with music that is already playing
      session.type = "transient";
    }
    context ??= new AudioContext();
    void context.resume();
  } catch {
    context = null;
  }
}

function play(tones: Tone[], volume: number): void {
  if (!context) {
    return;
  }
  for (const { pitch, at, length } of tones) {
    const start = context.currentTime + at;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = pitch;
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + length);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + length);
  }
}

export const playSound = (sound: SoundId, volume: VolumeId): void => play(SOUNDS[sound], VOLUMES[volume]);

export const playCountdown = (volume: VolumeId): void => play([COUNTDOWN_TONE], VOLUMES[volume]);
