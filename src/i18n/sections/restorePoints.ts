const en = {
  title: "Restore points",
  reasons: {
    import: "Before an import",
    restore: "Before restoring a backup",
    merge: "Before merging exercises",
    rollback: "Before going back",
  },
  workouts: (count: number) => `${count} ${count === 1 ? "workout" : "workouts"}`,
  confirmTitle: "Go back to this point?",
  confirmBody: (moment: string) =>
    `Everything goes back to how it was on ${moment}. What you have now stays as a restore point.`,
  confirm: "Go back",
  restoring: "Going back…",
};

const de: typeof en = {
  title: "Wiederherstellungspunkte",
  reasons: {
    import: "Vor einem Import",
    restore: "Vor dem Einspielen eines Backups",
    merge: "Vor dem Zusammenführen",
    rollback: "Vor dem Zurücksetzen",
  },
  workouts: (count) => `${count} ${count === 1 ? "Training" : "Trainings"}`,
  confirmTitle: "Auf diesen Stand zurück?",
  confirmBody: (moment) => `Alles wird wie am ${moment}. Der jetzige Stand bleibt als Punkt erhalten.`,
  confirm: "Zurücksetzen",
  restoring: "Wird zurückgesetzt…",
};

export const restorePoints = { en, de };
