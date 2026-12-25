const en = {
  share: "Share",
  title: (name: string) => `Share ${name}`,
  hint: "The link holds the whole template. Nothing is sent to a server.",
  copyLink: "Copy link",
  copied: "Link copied",
  saveFile: "Save as file",
  import: "Import a template",
  paste: "Paste a shared link here",
  pickFile: "Choose a file",
  broken: "That is not a shared template.",
  newExercises: (count: number) =>
    count === 1 ? "Adds 1 exercise you do not have yet." : `Adds ${count} exercises you do not have yet.`,
  add: "Add template",
};

const de: typeof en = {
  share: "Teilen",
  title: (name) => `${name} teilen`,
  hint: "Der Link enthält die ganze Vorlage. Nichts geht an einen Server.",
  copyLink: "Link kopieren",
  copied: "Link kopiert",
  saveFile: "Als Datei speichern",
  import: "Vorlage importieren",
  paste: "Geteilten Link hier einfügen",
  pickFile: "Datei wählen",
  broken: "Das ist keine geteilte Vorlage.",
  newExercises: (count) =>
    count === 1 ? "Legt 1 Übung an, die du noch nicht hast." : `Legt ${count} Übungen an, die du noch nicht hast.`,
  add: "Vorlage hinzufügen",
};

export const templateShare = { en, de };
