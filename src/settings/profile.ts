import { WEEKLY_PACES_LB } from "../data/health";
import type { Range } from "../shared/number";
import { choice, count, defineSection, height, hidden } from "./define";

const UNSET = { en: "Not set", de: "Nicht gesetzt" };

/** What a person can plausibly be; keeps a height of 18 or a year of 19 out. */
const BIRTH_YEARS: Range = [1900, new Date().getFullYear() - 5];
const HEIGHTS_CM: Range = [100, 250];
const RESTING_BPM: Range = [25, 150];

const written = (value: number) => ({ en: String(value), de: String(value).replace(".", ",") });

/** What the calculators need to know about the person; weight and girths come from the body log. */
export const profile = defineSection(
  "profile",
  { en: "About you", de: "Über dich" },
  {
    sex: choice({ en: "Sex", de: "Geschlecht" }, "male", {
      male: { en: "Male", de: "Männlich" },
      female: { en: "Female", de: "Weiblich" },
    }),
    birthYear: count({ en: "Year of birth", de: "Geburtsjahr" }, UNSET, BIRTH_YEARS),
    heightCm: height({ en: "Height", de: "Größe" }, UNSET, HEIGHTS_CM),
    restingHeartRate: count({ en: "Resting heart rate", de: "Ruhepuls" }, UNSET, RESTING_BPM),
    /** Entered in the planner, kilograms. */
    goalKg: hidden<number>(0, (stored) => (typeof stored === "number" && stored >= 0 ? stored : undefined)),
    kgPerWeek: choice(
      { en: "Change per week (kg)", de: "Änderung pro Woche (kg)" },
      "0.5",
      { "0.25": written(0.25), "0.5": written(0.5), "0.75": written(0.75), "1": written(1) },
      {
        label: { en: "Change per week (lb)", de: "Änderung pro Woche (lb)" },
        choices: {
          "0.25": written(WEEKLY_PACES_LB["0.25"]),
          "0.5": written(WEEKLY_PACES_LB["0.5"]),
          "0.75": written(WEEKLY_PACES_LB["0.75"]),
          "1": written(WEEKLY_PACES_LB["1"]),
        },
      },
    ),
    activity: choice({ en: "Activity", de: "Aktivität" }, "moderate", {
      sedentary: { en: "Mostly sitting", de: "Fast nur sitzen" },
      light: { en: "Light, 1-2 workouts", de: "Leicht, 1-2 Trainings" },
      moderate: { en: "Moderate, 3 workouts", de: "Mittel, 3 Trainings" },
      active: { en: "Active, 4-5 workouts", de: "Aktiv, 4-5 Trainings" },
      veryActive: { en: "Very active, daily", de: "Sehr aktiv, täglich" },
      extreme: { en: "Physical job and daily", de: "Körperlicher Job und täglich" },
    }),
    bmrFormula: choice({ en: "Formula", de: "Formel" }, "mifflin", {
      mifflin: { en: "Mifflin", de: "Mifflin" },
      harris: { en: "Harris", de: "Harris" },
      katch: { en: "Katch", de: "Katch" },
    }),
    proteinPerKg: choice({ en: "Protein per kg", de: "Eiweiß pro kg" }, "1.8", {
      "1.4": { en: "1.4 g", de: "1,4 g" },
      "1.6": { en: "1.6 g", de: "1,6 g" },
      "1.8": { en: "1.8 g", de: "1,8 g" },
      "2.2": { en: "2.2 g", de: "2,2 g" },
    }),
    fatShare: choice({ en: "Energy from fat", de: "Energie aus Fett" }, "25", {
      "20": { en: "20 %", de: "20 %" },
      "25": { en: "25 %", de: "25 %" },
      "30": { en: "30 %", de: "30 %" },
      "35": { en: "35 %", de: "35 %" },
    }),
    energyUnit: choice({ en: "Energy unit", de: "Energieeinheit" }, "kcal", {
      kcal: { en: "kcal", de: "kcal" },
      kj: { en: "kJ", de: "kJ" },
    }),
  },
);
