const en = {
  add: "Add own photo",
  replace: "Replace photo",
  remove: "Remove photo",
  storage: (count: number, size: string) => `${count} exercise ${count === 1 ? "photo" : "photos"}, ${size} MB`,
};

const de: typeof en = {
  add: "Eigenes Foto hinzufügen",
  replace: "Foto ersetzen",
  remove: "Foto entfernen",
  storage: (count, size) => `${count} ${count === 1 ? "Übungsfoto" : "Übungsfotos"}, ${size} MB`,
};

export const exercisePhoto = { en, de };
