import { useLanguage } from "../i18n";
import { useEffect } from "react";
import { isDark, resolveTheme, themeVariables } from "../core/theme";
import { useAppSelector } from "../store";

/** Puts the chosen look onto the document as CSS variables and data attributes. */
export function useLook(): void {
  const settings = useAppSelector((state) => state.settings);
  const { themeId, customThemes, textSize, density, corners, buttons, typeface, motion } = settings;
  const language = useLanguage();
  useEffect(() => {
    const dark = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const theme = resolveTheme(themeId, customThemes, dark.matches);
      const root = document.documentElement;
      Object.entries(themeVariables(theme)).forEach(([name, value]) => root.style.setProperty(name, value));
      root.style.colorScheme = isDark(theme) ? "dark" : "light";
      root.dataset.theme = isDark(theme) ? "dark" : "light";
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme.colours.background);
    };
    apply();
    dark.addEventListener("change", apply);
    return () => dark.removeEventListener("change", apply);
  }, [themeId, customThemes]);
  useEffect(() => {
    Object.assign(document.documentElement.dataset, { textSize, density, corners, buttons, typeface, motion });
    document.documentElement.lang = language;
  }, [textSize, density, corners, buttons, typeface, motion, language]);
}
