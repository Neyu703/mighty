const en = {
  title: "Back up your data",
  body: (workouts: number) =>
    `${workouts} ${workouts === 1 ? "workout is" : "workouts are"} only on this phone so far.`,
  save: "Save backup",
  later: "Later",
};

const de: typeof en = {
  title: "Sichere deine Daten",
  body: (workouts) =>
    `${workouts} ${workouts === 1 ? "Training liegt" : "Trainings liegen"} bisher nur auf diesem Handy.`,
  save: "Backup speichern",
  later: "Später",
};

export const backupReminder = { en, de };
