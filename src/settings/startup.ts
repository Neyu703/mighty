import { defineSection, toggle } from "./define";

export const startup = defineSection(
  "startup",
  { en: "Start", de: "Start" },
  { startAnimation: toggle({ en: "Start animation", de: "Startanimation" }, true) },
);
