import type { SoundId, VolumeId } from "../data/sounds";
import { playSound } from "./sound";

export interface SignalSettings {
  sound: boolean;
  restSound: SoundId;
  restVolume: VolumeId;
  restFlash: boolean;
}

/** Lights up the whole screen; three slow pulses, or a single fade when motion is reduced. */
function flash(): void {
  const layer = document.createElement("div");
  layer.className = "signalFlash";
  layer.setAttribute("aria-hidden", "true");
  document.body.append(layer);
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pulse = [{ opacity: 0 }, { opacity: 0.7, offset: 0.3 }, { opacity: 0 }];
  // Web animations, so the global reduced motion rule does not cut the signal away
  layer.animate(pulse, { duration: calm ? 1500 : 500, iterations: calm ? 1 : 3 }).onfinish = () => layer.remove();
}

/** What tells that a rest or a countdown is over, as far as it is switched on. */
export function signalEnd({ sound, restSound, restVolume, restFlash }: SignalSettings): void {
  if (sound) {
    playSound(restSound, restVolume);
  }
  if (restFlash) {
    flash();
  }
}
