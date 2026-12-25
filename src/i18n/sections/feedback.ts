const en = {
  title: "How did it feel?",
  why: "Optional. Your answers suggest a set more or less next time.",
  soreness: { question: "Still sore from last time?", answers: ["No", "A little", "Yes"] },
  joints: { question: "Joints?", answers: ["Fine", "Uneasy", "Hurt"] },
  workload: { question: "Amount of work?", answers: ["Easy", "Right", "Too much"] },
  more: "One set more?",
  fewer: "One set less?",
  reasons: {
    joints: (muscle: string) => `Joints hurt last time you trained ${muscle}.`,
    sore: (muscle: string) => `${muscle} was still sore last time.`,
    tooMuch: (muscle: string) => `${muscle} got too much work last time.`,
    easy: (muscle: string) => `${muscle} had recovered and found it easy.`,
  },
};

const de: typeof en = {
  title: "Wie hat es sich angefühlt?",
  why: "Freiwillig. Aus den Antworten kommt nächstes Mal ein Satz mehr oder weniger.",
  soreness: { question: "Noch Muskelkater vom letzten Mal?", answers: ["Nein", "Etwas", "Ja"] },
  joints: { question: "Gelenke?", answers: ["Gut", "Unruhig", "Schmerzen"] },
  workload: { question: "Menge?", answers: ["Locker", "Passt", "Zu viel"] },
  more: "Ein Satz mehr?",
  fewer: "Ein Satz weniger?",
  reasons: {
    joints: (muscle: string) => `Beim letzten Mal haben bei ${muscle} die Gelenke wehgetan.`,
    sore: (muscle: string) => `${muscle} hatte beim letzten Mal noch Muskelkater.`,
    tooMuch: (muscle: string) => `${muscle} war beim letzten Mal zu viel.`,
    easy: (muscle: string) => `${muscle} war erholt und hat sich gelangweilt.`,
  },
};

export const feedback = { en, de };
