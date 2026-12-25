import { choice, count, defineSection } from "./define";

const UNSET = { en: "Not set", de: "Nicht gesetzt" };

/** What the calculators need to know about the person; weight and girths come from the body log. */
export const profile = defineSection(
  "profile",
  { en: "About you", de: "Über dich" },
  {
    sex: choice({ en: "Sex", de: "Geschlecht" }, "male", {
      male: { en: "Male", de: "Männlich" },
      female: { en: "Female", de: "Weiblich" },
    }),
    birthYear: count({ en: "Year of birth", de: "Geburtsjahr" }, UNSET),
    heightCm: count({ en: "Height (cm)", de: "Größe (cm)" }, UNSET),
  },
);
