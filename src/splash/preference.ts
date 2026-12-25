import { useEffect } from "react";
import { resolveTheme, SYSTEM_THEME, themeVariables } from "../core/theme";
import { useAppSelector } from "../store";
import { SPLASH_KEY } from "./key";

/**
 * Remembers for the next start whether the animation may play and in which colours.
 * @param busy a workout is running, so a reload should return to it at once
 */
export function useSplashPreference(busy: boolean): void {
  const { startAnimation, motion, themeId, customThemes } = useAppSelector((state) => state.settings);
  useEffect(() => {
    // "System" follows the phone, which may change before the next start: the stylesheet decides then
    const system = themeId === SYSTEM_THEME;
    const colours = system ? {} : themeVariables(resolveTheme(themeId, customThemes, true));
    try {
      const enabled = startAnimation && motion !== "off";
      localStorage.setItem(SPLASH_KEY, JSON.stringify({ enabled, busy, system, colours }));
    } catch {
      // Storage blocked or full: the next start just uses the defaults
    }
  }, [busy, startAnimation, motion, themeId, customThemes]);
}
