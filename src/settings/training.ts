import { SET_TYPES, type SetType } from "../data/measurements";
import { de } from "../i18n/de";
import { en } from "../i18n/en";
import { choice, DEFAULT, defineSection, duration, hidden, numberPerKey, toggle } from "./define";
import { parseMaxes, type TrainingMaxes } from "../core/trainingMax";

export const training = defineSection(
  "training",
  { en: "Training", de: "Training" },
  {
    unit: choice({ en: "Weight unit", de: "Gewichtseinheit" }, "kg", {
      kg: { en: "kg", de: "kg" },
      lb: { en: "lb", de: "lb" },
    }),
    lengthUnit: choice({ en: "Length unit", de: "Längeneinheit" }, "cm", {
      cm: { en: "cm", de: "cm" },
      in: { en: "ft, in", de: "ft, in" },
    }),
    trainingMaxes: hidden<TrainingMaxes>({}, parseMaxes),
    restSeconds: duration({ en: "Default rest", de: "Standardpause" }, 120),
    autoRest: toggle({ en: "Start rest timer on tick", de: "Pausentimer beim Abhaken" }, true),
    restOvertime: toggle({ en: "Count on after the rest", de: "Nach der Pause weiterzählen" }, true),
    sound: toggle({ en: "Sound when rest is over", de: "Ton nach der Pause" }, true),
    soundKind: choice({ en: "Sound", de: "Ton" }, "beep", {
      beep: { en: "Beeps", de: "Piepen" },
      bell: { en: "Bell", de: "Glocke" },
      buzz: { en: "Buzzer", de: "Summer" },
    }),
    soundVolume: choice({ en: "Volume", de: "Lautstärke" }, "100", {
      "25": { en: "25 %", de: "25 %" },
      "50": { en: "50 %", de: "50 %" },
      "100": { en: "100 %", de: "100 %" },
    }),
    countdownBeeps: toggle({ en: "Count down the last 3 seconds", de: "Die letzten 3 Sekunden ansagen" }, false),
    flashScreen: toggle({ en: "Flash the screen", de: "Bildschirm aufblinken lassen" }, false),
    strengthLevel: toggle({ en: "Show strength level", de: "Kraftniveau anzeigen" }, true),
    showRecords: toggle({ en: "Point out new records", de: "Neue Rekorde anzeigen" }, true),
    idleMinutes: choice({ en: "Offer to end a forgotten workout", de: "Vergessenes Training beenden anbieten" }, "20", {
      "0": { en: "Never", de: "Nie" },
      "10": { en: "After 10 min", de: "Nach 10 min" },
      "20": { en: "After 20 min", de: "Nach 20 min" },
      "45": { en: "After 45 min", de: "Nach 45 min" },
    }),
    restEachSide: toggle({ en: "Rest after each side", de: "Pause nach jeder Seite" }, false),
    supersetJump: toggle(
      { en: "Jump to the next superset exercise", de: "Zur nächsten Supersatz-Übung springen" },
      true,
    ),
    keepAwake: toggle({ en: "Keep screen on", de: "Bildschirm anlassen" }, true),
    countBodyWeight: toggle({ en: "Count body weight into volume", de: "Körpergewicht zum Volumen zählen" }, false),
    appleHealth: toggle(
      { en: "Offer Apple Health after a workout", de: "Apple Health nach dem Training anbieten" },
      false,
    ),
    showPrevious: toggle({ en: "Show previous column", de: "Spalte „Zuletzt“" }, true),
    effortScale: choice({ en: "Effort as", de: "Anstrengung als" }, "rpe", {
      rpe: { en: "RPE", de: "RPE" },
      rir: { en: "Reps in reserve", de: "Wdh in Reserve" },
    }),
    nextAtEnd: choice({ en: "Next on the last field", de: "Weiter im letzten Feld" }, "tick", {
      tick: { en: "Ticks", de: "Hakt ab" },
      close: { en: "Closes", de: "Schließt" },
    }),
    dropShare: choice({ en: "Drop set weight", de: "Gewicht im Dropsatz" }, "80", {
      "0": { en: "Leave as it is", de: "Unverändert" },
      "70": { en: "70 % of the set above", de: "70 % vom Satz darüber" },
      "80": { en: "80 % of the set above", de: "80 % vom Satz darüber" },
      "90": { en: "90 % of the set above", de: "90 % vom Satz darüber" },
    }),
    backOffShare: choice({ en: "Back-off set weight", de: "Gewicht im Back-off-Satz" }, "85", {
      "70": { en: "70 % of the top set", de: "70 % vom Top-Satz" },
      "75": { en: "75 % of the top set", de: "75 % vom Top-Satz" },
      "80": { en: "80 % of the top set", de: "80 % vom Top-Satz" },
      "85": { en: "85 % of the top set", de: "85 % vom Top-Satz" },
      "90": { en: "90 % of the top set", de: "90 % vom Top-Satz" },
      "95": { en: "95 % of the top set", de: "95 % vom Top-Satz" },
    }),
    /** Own rest per set type; a missing one uses the default rest. */
    restByType: numberPerKey(SET_TYPES.filter((type) => type !== "normal") as SetType[], {
      label: (type) => ({ en: `Rest after ${en.editor.types[type]}`, de: `Pause nach ${de.editor.types[type]}` }),
      number: "duration",
      fallback: DEFAULT,
    }),
  },
);
