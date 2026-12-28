const en = {
  title: "Weights there are",
  of: (name: string) => `Weights: ${name}`,
  hint: "Suggestions, percentages, warm-ups, drop sets and the step buttons then only use these.",
  examples: "Separated by commas, e.g. 5, 11.3, 18.1. For every 2 from 2 to 30 type 2-30/2.",
  any: "Any",
  count: (count: number) => `${count} ${count === 1 ? "weight" : "weights"}`,
  unknown: (parts: string) => `Not understood: ${parts}`,
  save: "Save",
  clear: "Remove list",
};

const de: typeof en = {
  title: "Vorhandene Gewichte",
  of: (name) => `Gewichte: ${name}`,
  hint: "Vorschläge, Prozente, Aufwärm- und Dropsätze sowie + und − nehmen dann nur diese.",
  examples: "Mit Komma und Leerzeichen getrennt, z. B. 5, 11,3, 18,1. Für alle 2 von 2 bis 30: 2-30/2.",
  any: "Beliebig",
  count: (count) => `${count} ${count === 1 ? "Gewicht" : "Gewichte"}`,
  unknown: (parts) => `Nicht verstanden: ${parts}`,
  save: "Speichern",
  clear: "Liste entfernen",
};

export const racks = { en, de };
