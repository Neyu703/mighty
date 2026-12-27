const en = {
  label: (name: string) => `Animation: ${name}`,
  play: "Play",
  pause: "Pause",
  slow: "Slow",
  position: "Position in the movement",
  unavailable: "Animation not available. It needs the internet the first time.",
  retry: "Try again",
};

const de: typeof en = {
  label: (name) => `Animation: ${name}`,
  play: "Abspielen",
  pause: "Pause",
  slow: "Langsam",
  position: "Stelle in der Bewegung",
  unavailable: "Animation nicht verfügbar. Beim ersten Mal braucht sie Internet.",
  retry: "Nochmal versuchen",
};

export const motion = { en, de };
