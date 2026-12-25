const en = {
  target: "Goal",
  none: "Set",
  remove: "Remove",
  due: "By (optional)",
  best: "Best so far",
  reached: (date: string) => `Reached on ${date} ✓`,
  left: (amount: string) => `${amount} to go.`,
  by: (amount: string, date: string) => `${amount} to go until ${date}.`,
  overdue: (amount: string, date: string) => `${amount} to go, was due ${date}.`,
};

const de: typeof en = {
  target: "Ziel",
  none: "Setzen",
  remove: "Entfernen",
  due: "Bis (optional)",
  best: "Bisher",
  reached: (date) => `Erreicht am ${date} ✓`,
  left: (amount) => `Noch ${amount}.`,
  by: (amount, date) => `Noch ${amount} bis ${date}.`,
  overdue: (amount, date) => `Noch ${amount}, fällig war ${date}.`,
};

export const goals = { en, de };
