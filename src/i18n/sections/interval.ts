const en = {
  title: "Interval timer",
  presets: "Presets",
  work: "Work",
  rest: "Rest",
  rounds: "Rounds",
  start: "Start",
  again: "Set up again",
  phase: { ready: "Get ready", work: "Work", rest: "Rest", done: "Done" },
  round: (round: number, rounds: number) => `Round ${round} of ${rounds}`,
  completed: (count: number): string => (count === 1 ? "round completed" : "rounds completed"),
  log: (count: number) => (count === 1 ? "Log 1 set" : `Log ${count} sets`),
};

const de: typeof en = {
  title: "Intervalltimer",
  presets: "Vorlagen",
  work: "Arbeit",
  rest: "Pause",
  rounds: "Runden",
  start: "Start",
  again: "Neu einstellen",
  phase: { ready: "Bereit machen", work: "Arbeit", rest: "Pause", done: "Fertig" },
  round: (round: number, rounds: number) => `Runde ${round} von ${rounds}`,
  completed: (count: number) => (count === 1 ? "Runde geschafft" : "Runden geschafft"),
  log: (count: number) => (count === 1 ? "1 Satz eintragen" : `${count} Sätze eintragen`),
};

export const interval = { en, de };
