const en = {
  title: "Gym profile",
  hint: "Bars, plates and the weights there are belong to the chosen gym. A new one starts as a copy.",
  name: "Gym name",
  first: "My gym",
  at: (name: string) => `Gym: ${name}`,
  rename: (name: string) => `Rename “${name}”`,
  remove: (name: string) => `Delete “${name}”`,
  confirmRemove: "Tap again to delete",
};

const de: typeof en = {
  title: "Studio-Profil",
  hint: "Stangen, Scheiben und vorhandene Gewichte gehören zum gewählten Studio. Ein neues startet als Kopie.",
  name: "Name des Studios",
  first: "Mein Studio",
  at: (name) => `Studio: ${name}`,
  rename: (name) => `„${name}“ umbenennen`,
  remove: (name) => `„${name}“ löschen`,
  confirmRemove: "Zum Löschen nochmal tippen",
};

export const gyms = { en, de };
