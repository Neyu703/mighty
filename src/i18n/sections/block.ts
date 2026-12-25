const en = {
  ramp: "Ramp volume and effort",
  week: (week: number) => `Week ${week}`,
  deload: "Deload",
  deloadWeek: "Deload week: half the sets, lighter weights",
  setsLabel: "sets",
  rirLabel: "effort",
  sets: (change: number) =>
    change === 0 ? "± 0 sets" : `${change > 0 ? "+" : "−"}${Math.abs(change)} set${Math.abs(change) === 1 ? "" : "s"}`,
  rir: (rir: number) => `${rir} RIR`,
  less: (what: string) => `${what}: less`,
  more: (what: string) => `${what}: more`,
  aim: (effort: string) => `This week: aim for ${effort}.`,
  deloadAim: "Deload week. Stay well short of failure.",
};

const de: typeof en = {
  ramp: "Umfang und Anstrengung steigern",
  week: (week: number) => `Woche ${week}`,
  deload: "Deload",
  deloadWeek: "Deload-Woche: halbe Sätze, leichtere Gewichte",
  setsLabel: "Sätze",
  rirLabel: "Anstrengung",
  sets: (change: number) =>
    change === 0
      ? "± 0 Sätze"
      : `${change > 0 ? "+" : "−"}${Math.abs(change)} ${Math.abs(change) === 1 ? "Satz" : "Sätze"}`,
  rir: (rir: number) => `${rir} RIR`,
  less: (what: string) => `${what}: weniger`,
  more: (what: string) => `${what}: mehr`,
  aim: (effort: string) => `Diese Woche: Ziel ${effort}.`,
  deloadAim: "Deload-Woche. Deutlich vor dem Versagen aufhören.",
};

export const block = { en, de };
