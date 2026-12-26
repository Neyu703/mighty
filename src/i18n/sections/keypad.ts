const en = {
  label: "Number pad",
  hide: "Hide number pad",
  next: "Next",
  erase: "Delete digit",
  decimalSign: ".",
  range: (min: number | string, max: number | string) => `Allowed: ${min} to ${max}`,
  feet: "feet",
  inches: "inches",
  decimalName: "decimal point",
  hours: "Hours",
  minutes: "Minutes",
  seconds: "Seconds",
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
  feet: "Fuß",
  inches: "Zoll",
  decimalName: "Dezimalkomma",
  hours: "Stunden",
  minutes: "Minuten",
  seconds: "Sekunden",
  less: (step) => `${step} weniger`,
  more: (step) => `${step} mehr`,
};

export const keypad = { en, de };
