const en = {
  title: "Balance",
  groups: { push: "Push", pull: "Pull", upper: "Upper body", lower: "Legs" },
  even: "Well balanced.",
  lacking: {
    push: "Pushing is falling behind: add presses or triceps work.",
    pull: "Pulling is falling behind: add rows or pulldowns.",
    upper: "The upper body is falling behind.",
    lower: "Legs are falling behind: add squats, hinges or calf work.",
  },
  explanation: "Working sets in the chosen time span; assisting muscles count half.",
};

const de: typeof en = {
  title: "Balance",
  groups: { push: "Drücken", pull: "Ziehen", upper: "Oberkörper", lower: "Beine" },
  even: "Gut ausgeglichen.",
  lacking: {
    push: "Drücken kommt zu kurz: mehr Pressen oder Trizeps.",
    pull: "Ziehen kommt zu kurz: mehr Rudern oder Latzüge.",
    upper: "Der Oberkörper kommt zu kurz.",
    lower: "Die Beine kommen zu kurz: mehr Kniebeugen, Hüftstrecken oder Waden.",
  },
  explanation: "Arbeitssätze im gewählten Zeitraum, mithelfende Muskeln zählen halb.",
};

export const balance = { en, de };
