import { SECTIONS } from "./sections";

type Sections = typeof SECTIONS;

/** All texts of one language, keyed by section. */
export const inLanguage = <L extends "en" | "de">(language: L) =>
  Object.fromEntries(Object.entries(SECTIONS).map(([name, texts]) => [name, texts[language]])) as {
    [Name in keyof Sections]: Sections[Name][L];
  };
