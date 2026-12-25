const en = {
  open: "Generate a plan",
  title: "Your plan",
  create: "Create",
  goal: "Goal",
  goals: { muscle: "Muscle", strength: "Strength", endurance: "Endurance" },
  days: "Days per week",
  equipment: "What you can use",
  planName: (goal: string, days: number) => `${goal}, ${days} days`,
  shape: (days: number, weeks: number) => `${days} sessions a week for ${weeks} weeks. You can edit everything.`,
  missing: (muscles: string) => `Nothing to train these with: ${muscles}`,
  nothing: "Pick at least one kind of equipment.",
};

const de: typeof en = {
  open: "Plan erstellen lassen",
  title: "Dein Plan",
  create: "Erstellen",
  goal: "Ziel",
  goals: { muscle: "Muskeln", strength: "Kraft", endurance: "Ausdauer" },
  days: "Tage pro Woche",
  equipment: "Was du nutzen kannst",
  planName: (goal: string, days: number) => `${goal}, ${days} Tage`,
  shape: (days: number, weeks: number) => `${days} Einheiten pro Woche, ${weeks} Wochen. Alles bleibt bearbeitbar.`,
  missing: (muscles: string) => `Dafür fehlt Equipment: ${muscles}`,
  nothing: "Wähle mindestens ein Equipment.",
};

export const generator = { en, de };
