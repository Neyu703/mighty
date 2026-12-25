import type { UnitOverrides } from "../core/units";
import { CARDIO_FIELDS, type CardioField } from "../data/measurements";
import { choice, count, defineSection, hidden, toggle } from "./define";

const OFF = { en: "Off", de: "Aus" };

const time = (stored: unknown) => (stored === null || typeof stored === "number" ? stored : undefined);

const parseIds = (stored: unknown) =>
  Array.isArray(stored) ? stored.filter((id): id is string => typeof id === "string") : undefined;

export const PINNED_NOTE_LENGTH = 300;

/** Notes by exercise id; empty and unusable ones are dropped. */
function parseNotes(stored: unknown): Record<string, string> | undefined {
  if (typeof stored !== "object" || stored === null || Array.isArray(stored)) {
    return undefined;
  }
  return Object.fromEntries(
    Object.entries(stored).flatMap(([id, note]) =>
      typeof note === "string" && note.trim() ? [[id, note.slice(0, PINNED_NOTE_LENGTH)]] : [],
    ),
  );
}

function parseUnits(stored: unknown): UnitOverrides | undefined {
  if (typeof stored !== "object" || stored === null || Array.isArray(stored)) {
    return undefined;
  }
  return Object.fromEntries(
    Object.entries(stored).filter(([, unit]) => unit === "kg" || unit === "lb"),
  ) as UnitOverrides;
}

/** Unknown fields are dropped, so are exercises with none left. */
function parseCardio(stored: unknown): Record<string, CardioField[]> | undefined {
  if (typeof stored !== "object" || stored === null || Array.isArray(stored)) {
    return undefined;
  }
  return Object.fromEntries(
    Object.entries(stored).flatMap(([id, fields]) => {
      const known = CARDIO_FIELDS.filter((field) => Array.isArray(fields) && fields.includes(field));
      return known.length > 0 ? [[id, known]] : [];
    }),
  );
}

export const general = defineSection(
  "app",
  { en: "App", de: "App" },
  {
    language: choice({ en: "Language", de: "Sprache" }, "auto", {
      auto: { en: "Like the phone", de: "Wie das Handy" },
      en: { en: "English", de: "English" },
      de: { en: "Deutsch", de: "Deutsch" },
    }),
    startTab: choice({ en: "Start page", de: "Startseite" }, "workout", {
      workout: { en: "Workout", de: "Training" },
      history: { en: "History", de: "Verlauf" },
      exercises: { en: "Exercises", de: "Übungen" },
    }),
    pinnedNotes: hidden<Record<string, string>>({}, parseNotes),
    backupWorkouts: {
      ...count({ en: "Backup reminder after workouts", de: "Ans Backup erinnern nach Trainings" }, OFF),
      initial: 10,
    },
    backupDays: {
      ...count({ en: "Backup reminder after days", de: "Ans Backup erinnern nach Tagen" }, OFF),
      initial: 30,
    },
    backupPictures: toggle({ en: "Exercise photos in the backup", de: "Übungsfotos im Backup" }, true),
    favouriteExercises: hidden<string[]>([], parseIds),
    hiddenExercises: hidden<string[]>([], parseIds),
    /** Template folders trained in turn. */
    rotationFolders: hidden<string[]>([], parseIds),
    /** Exercises that hurt; suggestions never offer them. */
    excludedExercises: hidden<string[]>([], parseIds),
    /** Exercises whose logged weight is per hand. */
    perHandExercises: hidden<string[]>([], parseIds),
    exerciseUnits: hidden<UnitOverrides>({}, parseUnits),
    cardioFields: hidden<Record<string, CardioField[]>>({}, parseCardio),
    lastBackupAt: hidden<number | null>(null, time),
    backupPostponedAt: hidden<number | null>(null, time),
  },
);
