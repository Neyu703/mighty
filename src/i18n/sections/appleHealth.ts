const en = {
  intro:
    "A web app cannot write to Apple Health itself. A shortcut on your iPhone can: build it once, then every workout is one tap away.",
  setup: "Set up the shortcut, once",
  steps: [
    "Open the Shortcuts app, tap + and give the new shortcut exactly the name below.",
    "Add “Get Dictionary from Input”, with the shortcut input.",
    "Add “Get Dictionary Value” twice: once for the key start, once for the key minutes.",
    "Add “Log Workout”: type Strength Training, date is start, duration is minutes.",
  ],
  copy: "Copy name",
  copied: "Copied",
  open: "Open Shortcuts",
  then: "After a workout, the summary then shows “Send to Apple Health”. Keep the switch above on.",
  untested: "Not yet tried on a real iPhone.",
};

const de: typeof en = {
  intro:
    "Eine Web-App kann nicht selbst in Apple Health schreiben. Ein Kurzbefehl auf deinem iPhone kann es: einmal bauen, danach reicht pro Training ein Tipp.",
  setup: "Kurzbefehl einmalig einrichten",
  steps: [
    "App „Kurzbefehle“ öffnen, auf + tippen und den neuen Kurzbefehl genau so nennen wie unten.",
    "Aktion „Wörterbuch aus Eingabe abrufen“ hinzufügen (englisch: Get Dictionary from Input), mit der Kurzbefehleingabe.",
    "Zweimal „Wert aus Wörterbuch abrufen“ (Get Dictionary Value): einmal für den Schlüssel start, einmal für minutes.",
    "„Training protokollieren“ (Log Workout): Art Krafttraining, Datum ist start, Dauer ist minutes.",
  ],
  copy: "Name kopieren",
  copied: "Kopiert",
  open: "Kurzbefehle öffnen",
  then: "Nach einem Training zeigt die Zusammenfassung dann „An Apple Health senden“. Lass den Schalter oben an.",
  untested: "Noch nicht auf einem echten iPhone ausprobiert.",
};

export const appleHealth = { en, de };
