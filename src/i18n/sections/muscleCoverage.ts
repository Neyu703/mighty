const en = {
  button: "Muscles covered",
  none: "No working sets with known muscles yet.",
  sets: (count: string) => `${count} sets`,
  scale: (most: string) => `Colour scale from 0 to ${most} sets`,
};

const de: typeof en = {
  button: "Abgedeckte Muskeln",
  none: "Noch keine Arbeitssätze mit bekannten Muskeln.",
  sets: (count) => `${count} Sätze`,
  scale: (most) => `Farbskala von 0 bis ${most} Sätzen`,
};

export const muscleCoverage = { en, de };
