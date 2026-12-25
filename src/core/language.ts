import type { Language } from "./types";

/** What the language setting can hold; "auto" follows the device. */
export type LanguageChoice = "auto" | Language;

/** @param device the language tag of the device, e.g. "de-AT"; anything but German gets English */
export function resolveLanguage(choice: LanguageChoice, device: string): Language {
  if (choice !== "auto") {
    return choice;
  }
  return /^de\b/i.test(device) ? "de" : "en";
}
