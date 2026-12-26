const en = {
  heading: "Year in review",
  title: (year: number) => `Your ${year}`,
  streak: "Longest streak",
  records: "Records by exercise",
  month: "Strongest month",
  weekday: "Favourite day",
  top: "Most trained",
  times: (count: number) => `${count}×`,
};

const de: typeof en = {
  heading: "Jahresrückblick",
  title: (year: number) => `Dein ${year}`,
  streak: "Längste Serie",
  records: "Rekorde je Übung",
  month: "Stärkster Monat",
  weekday: "Lieblingstag",
  top: "Am häufigsten",
  times: (count: number) => `${count}×`,
};

export const year = { en, de };
