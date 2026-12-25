import { choice, defineSection, hidden } from "./define";

export const general = defineSection(
  "app",
  { en: "App", de: "App" },
  {
    language: choice({ en: "Language", de: "Sprache" }, "en", {
      en: { en: "English", de: "English" },
      de: { en: "Deutsch", de: "Deutsch" },
    }),
    startTab: choice({ en: "Start page", de: "Startseite" }, "workout", {
      workout: { en: "Workout", de: "Training" },
      history: { en: "History", de: "Verlauf" },
      exercises: { en: "Exercises", de: "Übungen" },
    }),
    lastBackupAt: hidden<number | null>(null, (stored) =>
      stored === null || typeof stored === "number" ? stored : undefined,
    ),
  },
);
