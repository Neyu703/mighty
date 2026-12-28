const en = {
  label: "Rest",
  skip: "Skip",
  end: "Stop rest",
  less: "15 seconds less",
  more: "15 seconds more",
  over: "Rest over",
  started: (time: string) => `Rest ${time} started`,
  change: (time: string, set: number) => `Rest after set ${set}: ${time}, change`,
  after: (set: number) => `Rest after set ${set}`,
  exact: "Exact time",
  all: "All sets",
};

const de: typeof en = {
  label: "Pause",
  skip: "Überspringen",
  end: "Pause stoppen",
  less: "15 Sekunden weniger",
  more: "15 Sekunden mehr",
  over: "Pause vorbei",
  started: (time: string) => `Pause ${time} gestartet`,
  change: (time: string, set: number) => `Pause nach Satz ${set}: ${time}, ändern`,
  after: (set: number) => `Pause nach Satz ${set}`,
  exact: "Genaue Zeit",
  all: "Alle Sätze",
};

export const rest = { en, de };
