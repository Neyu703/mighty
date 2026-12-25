const en = {
  title: "Muscle recovery",
  scale: "The stronger the colour, the more tired the muscle",
  rested: "rested",
  tired: "tired",
  estimate: "An estimate from your sets, their RPE and the days since. It cannot know how you slept or ate.",
  percent: (percent: number) => `${percent} % recovered`,
  restedList: (muscles: string) => `Rested: ${muscles}`,
};

const de: typeof en = {
  title: "Muskel-Erholung",
  scale: "Je kräftiger die Farbe, desto erschöpfter der Muskel",
  rested: "erholt",
  tired: "erschöpft",
  estimate: "Eine Schätzung aus deinen Sätzen, ihrem RPE und den Tagen seitdem. Schlaf und Essen kennt sie nicht.",
  percent: (percent) => `${percent} % erholt`,
  restedList: (muscles) => `Erholt: ${muscles}`,
};

export const recovery = { en, de };
