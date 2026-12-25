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

/** Two short beeps. */
export function beep(): void {
  if (!context) {
    return;
  }
  for (const offset of [0, 0.22]) {
    const start = context.currentTime + offset;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = 880;
    gain.gain.setValueAtTime(0.4, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.18);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + 0.18);
  }
}
