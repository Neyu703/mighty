/** How-to texts of the built-in exercises. */
import de from "../data/instructions/de.json";
import en from "../data/instructions/en.json";
import type { Language } from "./types";

/** Set-up, movement and what to watch out for. A string points at the exercise that shares the text. */
type Table = Partial<Record<string, string[] | string>>;

const TABLES: Record<Language, Table> = { en, de };

/** @returns null for exercises without a text, such as own ones */
export function instructionsFor(exerciseId: string, language: Language): string[] | null {
  const table = TABLES[language];
  const entry = table[exerciseId];
  const steps = typeof entry === "string" ? table[entry] : entry;
  return Array.isArray(steps) ? steps : null;
}
