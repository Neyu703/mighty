const en = {
  perSide: "Per side",
  barOnly: "Empty bar",
  closest: (weight: string) => `loads ${weight}`,
  bar: (weight: string) => `Bar ${weight}`,
  available: "Plates you have",
};

const de: typeof en = {
  perSide: "Pro Seite",
  barOnly: "Nur die Stange",
  closest: (weight) => `ergibt ${weight}`,
  bar: (weight) => `Stange ${weight}`,
  available: "Vorhandene Scheiben",
};

export const plates = { en, de };
