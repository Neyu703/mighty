const en = {
  title: (name: string) => `Install ${name} first`,
  steps: "Tap the Share button of your browser (Chrome or Safari), then Add to Home Screen.",
  importAfter: "Import and log in the installed app: it does not share data with this tab.",
  move: "The installed app does not see the data of this tab. Save a backup here and restore it there.",
};

const de: typeof en = {
  title: (name) => `Erst ${name} installieren`,
  steps: "Tipp im Browser (Chrome oder Safari) auf Teilen, dann „Zum Home-Bildschirm“.",
  importAfter: "Importier und logg erst in der installierten App: Sie teilt keine Daten mit diesem Tab.",
  move: "Die installierte App sieht die Daten aus diesem Tab nicht. Sichere hier ein Backup und spiel es dort ein.",
};

export const install = { en, de };
