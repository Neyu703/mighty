const en = {
  heading: "Year in review",
  title: (year: number) => `Your ${year}`,
  streak: "Longest streak",
  records: "New 1RM records",
  month: "Strongest month",
  weekday: "Favourite day",
  top: "Most trained",
  times: (count: number) => `${count}×`,
};

const de: typeof en = {
  heading: "Jahresrückblick",
  title: (year: number) => `Dein ${year}`,
  streak: "Längste Serie",
  records: "Neue 1RM-Rekorde",
  month: "Stärkster Monat",
  weekday: "Lieblingstag",
  top: "Am häufigsten",
  times: (count: number) => `${count}×`,
};

export const year = { en, de };
