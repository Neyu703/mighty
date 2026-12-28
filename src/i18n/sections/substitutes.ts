const en = {
  choose: "Substitutes if it is taken",
  hint: "One tap in the workout swaps them in, in this order. Sets, reps and rest stay.",
  chosen: "Chosen",
  save: "Save",
  planned: (names: string) => `If taken: ${names}`,
  taken: (name: string) => `Taken? Do ${name}`,
  back: (name: string) => `Back to ${name}`,
};

const de: typeof en = {
  choose: "Ersatz, falls besetzt",
  hint: "Im Training tauscht ein Tipp sie ein, in dieser Reihenfolge. Sätze, Wdh und Pause bleiben.",
  chosen: "Ausgewählt",
  save: "Speichern",
  planned: (names) => `Falls besetzt: ${names}`,
  taken: (name) => `Besetzt? Weiter mit ${name}`,
  back: (name) => `Zurück zu ${name}`,
};

export const substitutes = { en, de };
