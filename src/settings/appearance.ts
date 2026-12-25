import { parseTheme, PRESETS, type Theme } from "../core/theme";
import { choice, defineSection, hidden } from "./define";

export const appearance = defineSection(
  "look",
  { en: "Look", de: "Aussehen" },
  {
    themeId: hidden<string>(PRESETS[0]!.id, (stored) => (typeof stored === "string" ? stored : undefined)),
    customThemes: hidden<Theme[]>([], (stored) =>
      Array.isArray(stored) ? stored.map(parseTheme).filter((theme) => theme !== null) : undefined,
    ),
    textSize: choice({ en: "Text size", de: "Schriftgröße" }, "normal", {
      small: { en: "Small", de: "Klein" },
      normal: { en: "Normal", de: "Normal" },
      large: { en: "Large", de: "Groß" },
      huge: { en: "Huge", de: "Riesig" },
    }),
    density: choice({ en: "Spacing", de: "Abstände" }, "normal", {
      compact: { en: "Compact", de: "Kompakt" },
      normal: { en: "Normal", de: "Normal" },
      roomy: { en: "Roomy", de: "Luftig" },
    }),
    corners: choice({ en: "Corners", de: "Ecken" }, "soft", {
      square: { en: "Square", de: "Eckig" },
      soft: { en: "Soft", de: "Weich" },
      round: { en: "Round", de: "Rund" },
    }),
    buttons: choice(
      { en: "Button shape", de: "Knopfform" },
      "match",
      {
        match: { en: "As corners", de: "Wie Ecken" },
        pill: { en: "Pill", de: "Pille" },
        square: { en: "Square", de: "Eckig" },
      },
      { advanced: true },
    ),
    typeface: choice({ en: "Typeface", de: "Schriftart" }, "system", {
      system: { en: "System", de: "System" },
      rounded: { en: "Rounded", de: "Rund" },
      serif: { en: "Serif", de: "Serif" },
      mono: { en: "Mono", de: "Mono" },
    }),
    motion: choice({ en: "Animations", de: "Animationen" }, "full", {
      full: { en: "Full", de: "Voll" },
      calm: { en: "Calm", de: "Ruhig" },
      off: { en: "Off", de: "Aus" },
    }),
  },
);
