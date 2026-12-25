const en = {
  title: "Progress photos",
  pose: "Pose",
  poses: { front: "Front", side: "Side", back: "Back" },
  add: "Add photo",
  empty: "Take the first one to have something to compare with later.",
  compare: "Compare",
  before: "Before",
  after: "After",
  storage: (count: number, size: string) => `${count} ${count === 1 ? "photo" : "photos"}, ${size} MB.`,
  privacy: "They stay on this device and are not part of the backup.",
  export: "Export photos",
  import: "Import photos",
  imported: (count: number) => `Imported ${count} ${count === 1 ? "photo" : "photos"}`,
  unreadable: "That file cannot be read.",
  exportFailed: "The photos could not be exported.",
};

const de: typeof en = {
  title: "Fortschrittsfotos",
  pose: "Ansicht",
  poses: { front: "Vorne", side: "Seite", back: "Hinten" },
  add: "Foto hinzufügen",
  empty: "Mach das erste, damit du später etwas zum Vergleichen hast.",
  compare: "Vergleichen",
  before: "Vorher",
  after: "Nachher",
  storage: (count, size) => `${count} ${count === 1 ? "Foto" : "Fotos"}, ${size} MB.`,
  privacy: "Sie bleiben auf diesem Gerät und sind nicht im Backup.",
  export: "Fotos exportieren",
  import: "Fotos importieren",
  imported: (count) => `${count} ${count === 1 ? "Foto" : "Fotos"} importiert`,
  unreadable: "Diese Datei lässt sich nicht lesen.",
  exportFailed: "Die Fotos konnten nicht exportiert werden.",
};

export const photos = { en, de };
