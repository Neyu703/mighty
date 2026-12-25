/** How the end of a rest, a timed set or an interval makes itself noticed. */
import type { Settings } from "../../core/settings";
import { COUNTDOWN_SECONDS, SOUNDS, TICK } from "../../data/sounds";
import { play } from "../../platform/sound";
import "./alarm.scss";

const FLASH_MS = 1200;

const volumeOf = (settings: Settings): number => Number(settings.soundVolume) / 100;

/** Two soft pulses over the whole screen, above open dialogs too. */
function flash(): void {
  const layer = document.createElement("div");
  layer.className = "alarmFlash";
  layer.popover = "manual";
  document.body.append(layer);
  layer.showPopover?.();
  setTimeout(() => layer.remove(), FLASH_MS);
}

export function ring(settings: Settings): void {
  if (settings.sound) {
    play(SOUNDS[settings.soundKind], volumeOf(settings));
  }
  if (settings.flashScreen) {
    flash();
  }
}

/**
 * Ticks in the last seconds before `endsAt`, then rings. A timer that ended long ago stays quiet.
 * @returns a function that cancels what is still to come
 */
export function scheduleAlarm(settings: Settings, endsAt: number, onEnd: () => void): () => void {
  const timers: ReturnType<typeof setTimeout>[] = [];
  const later = (time: number, run: () => void) => timers.push(setTimeout(run, Math.max(0, time - Date.now())));
  if (settings.sound && settings.countdownBeeps) {
    for (const second of COUNTDOWN_SECONDS) {
      if (endsAt - second * 1000 > Date.now()) {
        later(endsAt - second * 1000, () => play(TICK, volumeOf(settings)));
      }
    }
  }
  later(endsAt, () => {
    if (Date.now() - endsAt < 5000) {
      ring(settings);
    }
    onEnd();
  });
  return () => timers.forEach(clearTimeout);
}
