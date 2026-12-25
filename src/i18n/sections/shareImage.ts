const en = {
  button: "Share as image",
  more: (count: number) => `and ${count} more exercises`,
  failed: "The picture could not be made.",
};

const de: typeof en = {
  button: "Als Bild teilen",
  more: (count) => `und ${count} weitere Übungen`,
  failed: "Das Bild konnte nicht erzeugt werden.",
};

export const shareImage = { en, de };
