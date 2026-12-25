import { useEffect } from "react";

/** Keeps the screen on while active; iOS drops the lock when the app is hidden, so it is taken again. */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || !("wakeLock" in navigator)) {
      return undefined;
    }
    let lock: WakeLockSentinel | null = null;
    let stopped = false;
    const take = async () => {
      if (document.visibilityState !== "visible") {
        return;
      }
      try {
        const next = await navigator.wakeLock.request("screen");
        if (stopped) {
          void next.release();
        } else {
          lock = next;
        }
      } catch {
        // Refused in low power mode; the screen then behaves as usual
      }
    };
    void take();
    document.addEventListener("visibilitychange", take);
    return () => {
      stopped = true;
      document.removeEventListener("visibilitychange", take);
      void lock?.release();
    };
  }, [active]);
}
