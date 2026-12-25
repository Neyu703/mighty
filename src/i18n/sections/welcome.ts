const en = {
  title: (name: string) => `Welcome to ${name}`,
  code: "en",
  skip: "Skip",
  next: "Next",
  start: "Start training",
  language: "Language",
  unit: "Weight unit",
  data: "Bring your history along: a backup, or an export from another tracker such as Strong or Hevy. You can also do this later in the settings.",
  imported: (count: number) => `${count} ${count === 1 ? "workout" : "workouts"} on this device.`,
};

const de: typeof en = {
  title: (name: string) => `Willkommen bei ${name}`,
  code: "de",
  skip: "Überspringen",
  next: "Weiter",
  start: "Los geht’s",
  language: "Sprache",
  unit: "Gewichtseinheit",
  data: "Nimm deinen Verlauf mit: ein Backup oder einen Export aus einem anderen Tracker wie Strong oder Hevy. Geht auch später in den Einstellungen.",
  imported: (count: number) => `${count} ${count === 1 ? "Training" : "Trainings"} auf diesem Gerät.`,
};

export const welcome = { en, de };
