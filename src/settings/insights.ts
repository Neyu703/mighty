import { defineSection, toggle } from "./define";

export const insights = defineSection(
  "insights",
  { en: "Charts", de: "Diagramme" },
  {
    weekGlance: toggle({ en: "This week on the start screen", de: "Diese Woche auf dem Startbildschirm" }, true),
    trendLines: toggle({ en: "Trend lines", de: "Trendlinien" }, true),
  },
);
