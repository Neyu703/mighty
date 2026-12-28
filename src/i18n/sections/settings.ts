const en = {
  title: "Settings",
  data: "Your data",
  dataNote: "Everything stays on this device. Save a backup now and then, for example to iCloud Drive.",
  backup: "Save backup",
  lastBackup: (date: string) => `Last backup: ${date}`,
  neverBackedUp: "Never backed up",
  importData: "Import data",
  apply: "Import",
  applying: "Importing…",
  backupFile: "Mighty backup",
  export: "Export",
  exportQuestion: "What is it for?",
  targets: {
    mighty: { name: "Mighty backup", hint: "Everything, templates and settings included. For this app." },
    strong: { name: "Strong layout", hint: "Strong cannot import files itself. Many other apps read this one." },
    hevy: { name: "Hevy", hint: "In Hevy: Settings → Export & Import Data → Import Strong CSV. Written in kg." },
    hevyCsv: { name: "Hevy layout", hint: "For Liftosaur and others that read Hevy files. Hevy itself cannot." },
    fitnotes: { name: "FitNotes", hint: "For apps that read FitNotes files. Not tried on a device yet." },
    fitbod: { name: "Fitbod layout", hint: "Fitbod has no documented import. Some other apps read it." },
  },
  exportAll: "Nothing gets lost.",
  exportNothing: "No workouts yet.",
  exportLoses: (what: string) => `This file cannot hold: ${what}. Templates are only in a backup.`,
  exportComplete: "All workouts fit into this file. Templates are only in a backup.",
  losses: {
    supersets: "superset links",
    sides: "left/right",
    exerciseNotes: "exercise notes",
    setNotes: "set notes",
    workoutNotes: "workout notes",
    workoutNames: "workout names",
    times: "time of day and duration",
    rpe: "RPE",
    restTimes: "rest times",
    setTypes: "back-off marks, partial and myo-reps",
    dropSets: "drop and failure sets",
    warmups: "warm-up marks",
    cardioExtras: "level, incline and calories",
    calories: "calories",
  },
  experimentalImport: "Experimental: never tried with a real export of this app. Please check the preview.",
  previewNew: (workouts: number, sets: number) =>
    `${workouts} new ${workouts === 1 ? "workout" : "workouts"} with ${sets} ${sets === 1 ? "set" : "sets"}`,
  previewCompleted: (count: number) => `${count} stored ${count === 1 ? "workout gains" : "workouts gain"} details`,
  previewThere: (count: number) => `${count} already there`,
  previewUnreadable: (count: number) =>
    `${count} ${count === 1 ? "workout with an unreadable date is" : "workouts with an unreadable date are"} left out`,
  previewBackup: (count: number) =>
    `${count} ${count === 1 ? "workout" : "workouts"}; entries with the same id are replaced, nothing is removed`,
  unknownTitle: "New exercise names",
  unknownBody: "Each becomes your own exercise, unless you match it to one that exists.",
  createNew: "Create as new",
  importDone: (workouts: number, exercises: number, completed: number) =>
    [
      `Imported ${workouts} ${workouts === 1 ? "workout" : "workouts"}`,
      exercises > 0 && `${exercises} new ${exercises === 1 ? "exercise" : "exercises"}`,
      completed > 0 && `${completed} completed with more details`,
    ]
      .filter(Boolean)
      .join(", ") + ".",
  restoreDone: (workouts: number) => `Backup restored (${workouts} workouts).`,
  unitTitle: "Which unit is this file in?",
  unitBody: "It does not say.",
  errors: {
    unknownFormat:
      "Unknown file. Exports from Strong, Hevy, FitNotes, Fitbod, StrongLifts, JEFIT and Liftosaur and Mighty backups work.",
    noData: "The file has no logged sets.",
    notBackup: "That is not a Mighty backup.",
    tooNew: "This backup comes from a newer app version. Update the app first.",
    unreadable: "The file could not be read.",
  },
  about: "About",
  version: "Version",
  credit:
    "Figure: MakeHuman body (CC0) with muscle shapes from fitmitwith-anatomy-atlas, based on Z-Anatomy and BodyParts3D, CC BY-SA 4.0.",
};

const de: typeof en = {
  title: "Mehr",
  data: "Deine Daten",
  dataNote: "Alles bleibt auf diesem Gerät. Sichere ab und zu ein Backup, zum Beispiel in iCloud Drive.",
  backup: "Backup speichern",
  lastBackup: (date) => `Letztes Backup: ${date}`,
  neverBackedUp: "Noch nie gesichert",
  importData: "Daten importieren",
  apply: "Importieren",
  applying: "Wird importiert…",
  backupFile: "Mighty-Backup",
  export: "Exportieren",
  exportQuestion: "Wofür soll es sein?",
  targets: {
    mighty: { name: "Mighty-Sicherung", hint: "Alles samt Vorlagen und Einstellungen. Für diese App." },
    strong: { name: "Strong-Format", hint: "Strong selbst kann nichts importieren. Viele andere Apps lesen es." },
    hevy: { name: "Hevy", hint: "In Hevy: Settings → Export & Import Data → Import Strong CSV. In kg." },
    hevyCsv: { name: "Hevy-Format", hint: "Für Liftosaur und andere, die Hevy-Dateien lesen. Hevy selbst nicht." },
    fitnotes: { name: "FitNotes", hint: "Für Apps, die FitNotes-Dateien lesen. Noch auf keinem Gerät probiert." },
    fitbod: { name: "Fitbod-Format", hint: "Fitbod hat keinen dokumentierten Import. Manche andere Apps lesen es." },
  },
  exportAll: "Nichts geht verloren.",
  exportNothing: "Noch keine Trainings.",
  exportLoses: (what: string) => `Diese Datei kann nicht fassen: ${what}. Vorlagen stecken nur in einer Sicherung.`,
  exportComplete: "Alle Trainings passen in diese Datei. Vorlagen stecken nur in einer Sicherung.",
  losses: {
    supersets: "Supersätze",
    sides: "links/rechts",
    exerciseNotes: "Übungsnotizen",
    setNotes: "Satznotizen",
    workoutNotes: "Trainingsnotizen",
    workoutNames: "Trainingsnamen",
    times: "Uhrzeit und Dauer",
    rpe: "RPE",
    restTimes: "Pausenzeiten",
    setTypes: "Back-off-Markierungen, Teilwiederholungen und Myo-Reps",
    dropSets: "Drop- und Versagenssätze",
    warmups: "Aufwärm-Markierungen",
    cardioExtras: "Stufe, Steigung und Kalorien",
    calories: "Kalorien",
  },
  experimentalImport: "Experimentell: nie mit einem echten Export dieser App geprüft. Bitte schau dir die Vorschau an.",
  previewNew: (workouts, sets) =>
    `${workouts} ${workouts === 1 ? "neues Training" : "neue Trainings"} mit ${sets} ${sets === 1 ? "Satz" : "Sätzen"}`,
  previewCompleted: (count) =>
    `${count} ${count === 1 ? "vorhandenes Training wird" : "vorhandene Trainings werden"} ergänzt`,
  previewThere: (count) => `${count} ${count === 1 ? "ist" : "sind"} schon da`,
  previewUnreadable: (count) =>
    `${count} ${count === 1 ? "Training mit unlesbarem Datum fehlt" : "Trainings mit unlesbarem Datum fehlen"}`,
  previewBackup: (count) =>
    `${count} ${count === 1 ? "Training" : "Trainings"}; gleiche Einträge werden ersetzt, nichts wird gelöscht`,
  unknownTitle: "Neue Übungsnamen",
  unknownBody: "Jede wird eine eigene Übung, außer du ordnest sie einer vorhandenen zu.",
  createNew: "Neu anlegen",
  importDone: (workouts, exercises, completed) =>
    [
      `${workouts} ${workouts === 1 ? "Training" : "Trainings"} importiert`,
      exercises > 0 && `${exercises} ${exercises === 1 ? "neue Übung" : "neue Übungen"}`,
      completed > 0 && `${completed} ergänzt`,
    ]
      .filter(Boolean)
      .join(", ") + ".",
  restoreDone: (workouts) => `Backup eingespielt (${workouts} Trainings).`,
  unitTitle: "In welcher Einheit ist die Datei?",
  unitBody: "Sie sagt es nicht.",
  errors: {
    unknownFormat:
      "Unbekannte Datei. Es gehen Exporte aus Strong, Hevy, FitNotes, Fitbod, StrongLifts, JEFIT, Liftosaur und Mighty-Backups.",
    noData: "Die Datei enthält keine Sätze.",
    notBackup: "Das ist kein Mighty-Backup.",
    tooNew: "Dieses Backup stammt von einer neueren App-Version. Aktualisiere zuerst die App.",
    unreadable: "Die Datei ließ sich nicht lesen.",
  },
  about: "Über",
  version: "Version",
  credit:
    "Figur: MakeHuman-Körper (CC0) mit Muskelformen aus fitmitwith-anatomy-atlas, basierend auf Z-Anatomy und BodyParts3D, CC BY-SA 4.0.",
};

export const settings = { en, de };
