const en = {
  add: "Sick, injured or travelling",
  edit: "Change time off",
  reason: "Reason",
  reasons: { sick: "Sick", injured: "Injured", travel: "Travelling" },
  from: "First day",
  to: "Last day",
  hint: "Such a week does not break your streak, and no planned workout counts as missed.",
  invalid: "The last day cannot be before the first.",
};

const de: typeof en = {
  add: "Krank, verletzt oder auf Reisen",
  edit: "Auszeit ändern",
  reason: "Grund",
  reasons: { sick: "Krank", injured: "Verletzt", travel: "Auf Reisen" },
  from: "Erster Tag",
  to: "Letzter Tag",
  hint: "So eine Woche unterbricht deine Serie nicht, und kein geplantes Training gilt als verpasst.",
  invalid: "Der letzte Tag kann nicht vor dem ersten liegen.",
};

export const away = { en, de };
