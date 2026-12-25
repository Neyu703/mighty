const en = {
  title: (minutes: number) => `About ${minutes} min. Less time today?`,
  label: "Time there is",
  minutes: (minutes: number) => `${minutes} min`,
  superset: (first: string, second: string) => `Superset ${first} and ${second}`,
  sets: (name: string, count: number) => `${name}: ${count} set${count === 1 ? "" : "s"} less`,
  drop: (name: string) => `Leave out ${name}`,
  shortest: (minutes: number) => `The shortest version still takes about ${minutes} min.`,
  start: (minutes: number) => `Start shorter, about ${minutes} min`,
};

const de: typeof en = {
  title: (minutes: number) => `Etwa ${minutes} min. Heute weniger Zeit?`,
  label: "Verfügbare Zeit",
  minutes: (minutes: number) => `${minutes} min`,
  superset: (first: string, second: string) => `Supersatz aus ${first} und ${second}`,
  sets: (name: string, count: number) => `${name}: ${count} ${count === 1 ? "Satz" : "Sätze"} weniger`,
  drop: (name: string) => `${name} weglassen`,
  shortest: (minutes: number) => `Die kürzeste Version dauert noch etwa ${minutes} min.`,
  start: (minutes: number) => `Kürzer starten, etwa ${minutes} min`,
};

export const trim = { en, de };
