const en = {
  title: (name: string) => `Update “${name}”?`,
  body: "This workout had other exercises or sets than the template.",
  update: "Update template",
  saveNew: "Save as new template",
  keep: "Keep it as it was",
};

const de: typeof en = {
  title: (name) => `„${name}“ aktualisieren?`,
  body: "Dieses Training hatte andere Übungen oder Sätze als die Vorlage.",
  update: "Vorlage aktualisieren",
  saveNew: "Als neue Vorlage speichern",
  keep: "Vorlage so lassen",
};

export const templateOffer = { en, de };
