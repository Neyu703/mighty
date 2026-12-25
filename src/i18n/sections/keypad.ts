const en = {
  label: "Number pad",
  hide: "Hide number pad",
  next: "Next",
  erase: "Delete digit",
  less: (step: number) => `${step} less`,
  more: (step: number) => `${step} more`,
};

const de: typeof en = {
  label: "Ziffernfeld",
  hide: "Ziffernfeld ausblenden",
  next: "Weiter",
  erase: "Ziffer löschen",
  less: (step) => `${step} weniger`,
  more: (step) => `${step} mehr`,
};

export const keypad = { en, de };
