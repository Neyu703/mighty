const en = {
  title: "Workout complete",
  newRecords: (count: number) => `${count} new ${count === 1 ? "record" : "records"}`,
  noRecords: "Logged",
  firstTime: "First time, today sets the bar.",
  toHealth: "Send to Apple Health",
  toHealthHint: (shortcut: string) => `Needs a shortcut named “${shortcut}” on this iPhone.`,
  same: "same as last time",
  against: (difference: string) => `${difference} since last time`,
};

const de: typeof en = {
  title: "Training geschafft",
  newRecords: (count) => `${count} ${count === 1 ? "neuer Rekord" : "neue Rekorde"}`,
  noRecords: "Geloggt",
  firstTime: "Erstes Mal, ab jetzt gilt das als Messlatte.",
  toHealth: "An Apple Health senden",
  toHealthHint: (shortcut) => `Braucht auf diesem iPhone einen Kurzbefehl namens „${shortcut}“.`,
  same: "wie letztes Mal",
  against: (difference) => `${difference} seit letztem Mal`,
};

export const summary = { en, de };
