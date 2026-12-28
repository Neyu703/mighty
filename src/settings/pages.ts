/**
 * How the settings page is laid out: short pages of small groups, sorted by what someone looks for,
 * not by the feature that declares a setting. Every setting with a row belongs to exactly one group;
 * a test makes sure of it.
 */
import type { Settings } from "../core/settings";
import type { Label } from "./define";

/** Parts of a page that are more than rows of settings. */
export type Widget = "theme" | "gym" | "racks" | "testAlarm" | "backup" | "healthGuide";

export interface Group {
  title?: Label;
  hint?: Label;
  /** Seldom needed: shown after a tap on the title. */
  folded?: boolean;
  fields?: readonly (keyof Settings)[];
  widget?: Widget;
}

export interface Page {
  id: "training" | "rest" | "gym" | "suggestions" | "look" | "general" | "goals" | "profile" | "health" | "data";
  title: Label;
  /** Further words the search should find the page by. */
  keywords?: Label;
  /** What the overview shows next to the title: a setting, or what a widget knows. */
  value?: keyof Settings | "theme" | "gym" | "backup";
  groups: readonly Group[];
}

export const PAGE_GROUPS: readonly (readonly Page[])[] = [
  [
    {
      id: "training",
      title: { en: "Workout", de: "Training" },
      keywords: { en: "logging sets", de: "Sätze loggen" },
      value: "unit",
      groups: [
        { title: { en: "Sets", de: "Sätze" }, fields: ["unit", "lengthUnit", "showPrevious", "effortScale"] },
        {
          title: { en: "During the workout", de: "Während des Trainings" },
          fields: ["keepAwake", "supersetJump", "showRecords", "strengthLevel", "idleMinutes"],
        },
        {
          title: { en: "Fine tuning", de: "Feinheiten" },
          folded: true,
          fields: ["nextAtEnd", "dropShare", "backOffShare", "countBodyWeight"],
        },
      ],
    },
    {
      id: "rest",
      title: { en: "Rest timer", de: "Pausentimer" },
      keywords: { en: "sound alarm", de: "Ton Signal" },
      value: "restSeconds",
      groups: [
        { title: { en: "Timer", de: "Timer" }, fields: ["restSeconds", "autoRest", "restOvertime", "restEachSide"] },
        {
          title: { en: "When the rest is over", de: "Wenn die Pause um ist" },
          hint: {
            en: "The phone has to stay unlocked, browsers cannot ring behind the lock screen.",
            de: "Das Handy muss entsperrt bleiben, hinter dem Sperrbildschirm kann der Browser nicht klingeln.",
          },
          fields: ["sound", "soundKind", "soundVolume", "countdownBeeps", "flashScreen"],
          widget: "testAlarm",
        },
        { title: { en: "Rest per set type", de: "Pause je Satzart" }, folded: true, fields: ["restByType"] },
      ],
    },
    {
      id: "gym",
      title: { en: "Gym and plates", de: "Studio und Scheiben" },
      keywords: { en: "bars equipment dumbbells stack", de: "Stangen Geräte Kurzhanteln Gewichtsblock" },
      value: "gym",
      groups: [
        {
          title: { en: "Where you train", de: "Wo du trainierst" },
          hint: {
            en: "Each gym keeps its own bars, plates and weights.",
            de: "Jedes Studio merkt sich eigene Stangen, Scheiben und Gewichte.",
          },
          widget: "gym",
        },
        { title: { en: "Empty bar", de: "Leere Stange" }, fields: ["bars"] },
        { title: { en: "Plates there are", de: "Vorhandene Scheiben" }, folded: true, fields: ["platesOff"] },
        {
          title: { en: "Weights there are", de: "Vorhandene Gewichte" },
          hint: {
            en: "One machine gets its own list under “Targets and timers” in its options during a workout.",
            de: "Eine einzelne Maschine bekommt ihre Liste im Training: Optionen zur Übung, „Ziele und Timer“.",
          },
          widget: "racks",
        },
        { title: { en: "Weight steps", de: "Gewichtsschritte" }, folded: true, fields: ["steps"] },
      ],
    },
    {
      id: "suggestions",
      title: { en: "Suggestions and warm-up", de: "Vorschläge und Aufwärmen" },
      keywords: { en: "progression deload injury", de: "Progression Deload Verletzung" },
      value: "suggestions",
      groups: [
        {
          title: { en: "Suggestions", de: "Vorschläge" },
          hint: {
            en: "What to lift next, worked out from your last workouts.",
            de: "Was du als Nächstes hebst, berechnet aus deinen letzten Trainings.",
          },
          fields: ["suggestions", "scheme", "volumeFeedback", "deloadEvery"],
        },
        { title: { en: "Fixed rep range", de: "Fester Wdh-Bereich" }, folded: true, fields: ["repMin", "repMax"] },
        {
          title: { en: "Muscles to leave out", de: "Muskeln auslassen" },
          hint: {
            en: "For injuries: switched off is never suggested.",
            de: "Bei Verletzungen: aus wird nie vorgeschlagen.",
          },
          folded: true,
          fields: ["excludedMuscles"],
        },
        { title: { en: "Warm-up sets", de: "Aufwärmsätze" }, folded: true, fields: ["warmupOff"] },
        {
          title: { en: "Warm-up weights and reps", de: "Aufwärmgewichte und Wdh" },
          folded: true,
          fields: ["warmupPercents", "warmupReps"],
        },
      ],
    },
  ],
  [
    {
      id: "look",
      title: { en: "Appearance", de: "Aussehen" },
      keywords: { en: "colour theme dark light design", de: "Farbe Thema dunkel hell Design" },
      value: "theme",
      groups: [
        { widget: "theme" },
        { title: { en: "Text and space", de: "Text und Platz" }, fields: ["textSize", "typeface", "density"] },
        { title: { en: "Shape", de: "Form" }, fields: ["corners", "buttons"] },
        { title: { en: "Movement", de: "Bewegung" }, fields: ["motion", "startAnimation"] },
      ],
    },
    {
      id: "general",
      title: { en: "Language and start", de: "Sprache und Start" },
      value: "language",
      groups: [{ fields: ["language", "startTab"] }],
    },
    {
      id: "goals",
      title: { en: "Goals and charts", de: "Ziele und Diagramme" },
      value: "weeklyGoal",
      groups: [
        { title: { en: "Your week", de: "Deine Woche" }, fields: ["weeklyGoal", "weekGlance"] },
        { title: { en: "Charts", de: "Diagramme" }, fields: ["trendLines"] },
      ],
    },
    {
      id: "profile",
      title: { en: "About you", de: "Über dich" },
      keywords: { en: "body calories protein", de: "Körper Kalorien Eiweiß" },
      groups: [
        {
          title: { en: "You", de: "Du" },
          hint: {
            en: "For the calculators and strength levels. Stays on this phone.",
            de: "Für die Rechner und das Kraftniveau. Bleibt auf diesem Handy.",
          },
          fields: ["sex", "birthYear", "heightCm", "restingHeartRate"],
        },
        { title: { en: "Nutrition", de: "Ernährung" }, fields: ["activity", "kgPerWeek"] },
        {
          title: { en: "Calorie formula", de: "Kalorienformel" },
          folded: true,
          fields: ["bmrFormula", "proteinPerKg", "fatShare", "energyUnit"],
        },
      ],
    },
  ],
  [
    {
      id: "health",
      title: { en: "Apple Health", de: "Apple Health" },
      keywords: { en: "iPhone shortcut connect", de: "iPhone Kurzbefehl verbinden" },
      value: "appleHealth",
      groups: [{ fields: ["appleHealth"] }, { widget: "healthGuide" }],
    },
    {
      id: "data",
      title: { en: "Backup and data", de: "Backup und Daten" },
      keywords: {
        en: "export import restore Strong Hevy StrongLifts JEFIT Liftosaur",
        de: "Export Import wiederherstellen Strong Hevy StrongLifts JEFIT Liftosaur",
      },
      value: "backup",
      groups: [
        { widget: "backup" },
        {
          title: { en: "Reminders", de: "Erinnerungen" },
          fields: ["backupWorkouts", "backupDays", "backupPictures"],
        },
      ],
    },
  ],
];

export const PAGES: readonly Page[] = PAGE_GROUPS.flat();
