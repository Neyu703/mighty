const en = {
  title: "This week",
  lastWeek: (value: string) => `Last week ${value}`,
  goal: (done: number, goal: number) => `${done} of ${goal} workouts`,
  streak: (weeks: number) => `${weeks} ${weeks === 1 ? "week" : "weeks"} in a row`,
  noStreak: "Meet the goal to start a streak",
};

const de: typeof en = {
  title: "Diese Woche",
  lastWeek: (value) => `Letzte Woche ${value}`,
  goal: (done, goal) => `${done} von ${goal} Trainings`,
  streak: (weeks) => `${weeks} ${weeks === 1 ? "Woche" : "Wochen"} in Folge`,
  noStreak: "Schaff das Ziel, dann startet die Serie",
};

export const weekGlance = { en, de };
