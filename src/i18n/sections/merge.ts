const en = {
  button: "Merge into another exercise",
  busy: "This exercise is open in a workout or template. Close that first.",
  pick: "Merge into",
  sameKind: "Only exercises that record the same values are listed.",
  title: (from: string, into: string) => `Merge ${from} into ${into}?`,
  preview: (workouts: number, from: string) =>
    `${workouts} ${workouts === 1 ? "workout changes" : "workouts change"}, templates too. ${from} is removed.`,
  confirm: "Merge",
  done: (from: string) => `${from} merged`,
};

const de: typeof en = {
  button: "In andere Übung überführen",
  busy: "Diese Übung ist gerade in einem Training oder einer Vorlage offen. Schließ das erst.",
  pick: "Überführen in",
  sameKind: "Hier stehen nur Übungen, die dieselben Werte erfassen.",
  title: (from, into) => `${from} in ${into} überführen?`,
  preview: (workouts, from) =>
    `${workouts} ${workouts === 1 ? "Training ändert sich" : "Trainings ändern sich"}, Vorlagen auch. ${from} wird entfernt.`,
  confirm: "Zusammenführen",
  done: (from) => `${from} überführt`,
};

export const merge = { en, de };
