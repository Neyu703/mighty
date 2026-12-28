const en = {
  title: "× body weight",
  hint: "Divided by your body weight on that day, as last weighed.",
  missing: "not weighed before",
  none: "No body weight from before these workouts. Enter it under Body.",
  left: (count: number) =>
    `${count} ${count === 1 ? "workout is" : "workouts are"} missing, from before you first weighed yourself.`,
};

const de: typeof en = {
  title: "× Körpergewicht",
  hint: "Geteilt durch dein Körpergewicht an dem Tag, nach der letzten Messung.",
  missing: "vorher nicht gewogen",
  none: "Kein Körpergewicht aus der Zeit vor diesen Trainings. Trag es unter Körper ein.",
  left: (count) =>
    `${count} ${count === 1 ? "Training fehlt" : "Trainings fehlen"}, weil du dich davor noch nicht gewogen hattest.`,
};

export const perBody = { en, de };
