const en = {
  label: "Number pad",
  hide: "Hide number pad",
  next: "Next",
  erase: "Delete digit",
  decimalSign: ".",
  range: (min: number, max: number) => `Allowed: ${min} to ${max}`,
  decimalName: "decimal point",
  less: (step: number) => `${step} less`,
  more: (step: number) => `${step} more`,
};

const de: typeof en = {
  label: "Ziffernfeld",
  hide: "Ziffernfeld ausblenden",
  next: "Weiter",
  erase: "Ziffer löschen",
  decimalSign: ",",
  range: (min, max) => `Erlaubt: ${min} bis ${max}`,
  decimalName: "Dezimalkomma",
  less: (step) => `${step} weniger`,
  more: (step) => `${step} mehr`,
};

export const keypad = { en, de };
