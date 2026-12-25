const en = {
  label: "Stopwatch",
  countUp: "Start stopwatch",
  countDown: (from: string) => `Count down ${from}`,
  stop: "Stop",
  over: "Time is up",
};

const de: typeof en = {
  label: "Stoppuhr",
  countUp: "Stoppuhr starten",
  countDown: (from) => `${from} herunterzählen`,
  stop: "Stopp",
  over: "Zeit ist um",
};

export const timer = { en, de };
