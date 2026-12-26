const en = {
  title: "Strength level",
  above: (percent: number) => `Stronger than ${percent} %`,
  top: (percent: number) => `Stronger than over ${percent} %`,
  lowest: "Below the weakest 1 %",
  lifters: { male: "male", female: "female" },
  basis: (max: string, body: string, lifters: string) =>
    `Estimated 1RM ${max}, compared with ${lifters} lifters at ${body} body weight.`,
  caveat: (source: string) =>
    `The others are raw competition lifters (${source}), so this reads stricter than a gym average.`,
  needsSet: "Log a working set of 10 reps or fewer to see where you stand.",
  needsWeight: "Your body weight is needed to see where you stand.",
  enterWeight: "Enter body weight",
};

const de: typeof en = {
  title: "Kraftniveau",
  above: (percent: number) => `Stärker als ${percent} %`,
  top: (percent: number) => `Stärker als über ${percent} %`,
  lowest: "Unter den schwächsten 1 %",
  lifters: { male: "Männern", female: "Frauen" },
  basis: (max: string, body: string, lifters: string) =>
    `Geschätztes 1RM ${max}, verglichen mit ${lifters} bei ${body} Körpergewicht.`,
  caveat: (source: string) =>
    `Verglichen wird mit Wettkampfhebern ohne Ausrüstung (${source}), also strenger als der Schnitt im Gym.`,
  needsSet: "Trag einen Arbeitssatz mit höchstens 10 Wdh ein, dann siehst du dein Niveau.",
  needsWeight: "Für dein Niveau fehlt noch dein Körpergewicht.",
  enterWeight: "Körpergewicht eintragen",
};

export const strength = { en, de };
