const en = {
  previous: "Previous month",
  next: "Next month",
  workouts: (count: number) => `${count} ${count === 1 ? "workout" : "workouts"}`,
  pick: "Tap a marked day to see its workouts.",
  none: "No workouts this month.",
};

const de: typeof en = {
  previous: "Voriger Monat",
  next: "Nächster Monat",
  workouts: (count) => `${count} ${count === 1 ? "Training" : "Trainings"}`,
  pick: "Tippe auf einen markierten Tag, um die Trainings zu sehen.",
  none: "In diesem Monat kein Training.",
};

export const calendar = { en, de };
