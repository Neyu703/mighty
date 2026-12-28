const en = {
  previous: "Previous month",
  next: "Next month",
  workouts: (count: number) => `${count} ${count === 1 ? "workout" : "workouts"}`,
  pick: "Tap a marked day to see what is on it.",
  none: "No workouts this month.",
  planned: (names: string) => `planned: ${names}`,
  moved: "moved",
  span: "Shown time",
  spans: { month: "Month", year: "Year" },
  previousYear: "Previous year",
  nextYear: "Next year",
  yearHint: "The larger the dot, the more sets. Rings are time off. Tap a month to open it.",
};

const de: typeof en = {
  previous: "Voriger Monat",
  next: "Nächster Monat",
  workouts: (count) => `${count} ${count === 1 ? "Training" : "Trainings"}`,
  pick: "Tippe auf einen markierten Tag, um zu sehen, was dort steht.",
  none: "In diesem Monat kein Training.",
  planned: (names) => `geplant: ${names}`,
  moved: "verschoben",
  span: "Zeitraum",
  spans: { month: "Monat", year: "Jahr" },
  previousYear: "Voriges Jahr",
  nextYear: "Nächstes Jahr",
  yearHint: "Je größer der Punkt, desto mehr Sätze. Ringe sind Auszeiten. Tippe auf einen Monat, um ihn zu öffnen.",
};

export const calendar = { en, de };
