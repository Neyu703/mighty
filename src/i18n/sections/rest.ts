const en = {
  label: "Rest",
  skip: "Skip",
  less: "15 seconds less",
  more: "15 seconds more",
  over: "Rest over",
  change: (time: string) => `Rest ${time}, change`,
  after: (set: number) => `Rest after set ${set}`,
  exact: "Exact time",
  all: "All sets",
};

const de: typeof en = {
  label: "Pause",
  skip: "Überspringen",
  less: "15 Sekunden weniger",
  more: "15 Sekunden mehr",
  over: "Pause vorbei",
  change: (time: string) => `Pause ${time}, ändern`,
  after: (set: number) => `Pause nach Satz ${set}`,
  exact: "Genaue Zeit",
  all: "Alle Sätze",
};

export const rest = { en, de };
