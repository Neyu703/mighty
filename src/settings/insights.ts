import { defineSection, toggle } from "./define";

export const insights = defineSection(
  "insights",
  { en: "Charts", de: "Diagramme" },
  {
    trendLines: toggle({ en: "Trend lines", de: "Trendlinien" }, true),
  },
);
