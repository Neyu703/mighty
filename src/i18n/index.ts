import { resolveLanguage } from "../core/language";
import { useAppSelector } from "../store";
import { de } from "./de";
import { en } from "./en";
import type { Language } from "../core/types";

const MESSAGES = { en, de };

export const useLanguage = (): Language =>
  useAppSelector((state) => resolveLanguage(state.settings.language, navigator.language));

export const useMessages = () => MESSAGES[useLanguage()];

const LOCALES: Record<Language, string> = { en: "en-GB", de: "de-DE" };

export function useFormat() {
  const language = useLanguage();
  const locale = LOCALES[language];
  return {
    /** A ready-made text such as "82.5 kg × 8" with the decimal separator of the language. */
    decimals: (text: string) => (language === "de" ? text.replace(/(\d)\.(\d)/g, "$1,$2") : text),
    number: (value: number, digits = 2) => value.toLocaleString(locale, { maximumFractionDigits: digits }),
    day: (time: number) =>
      new Date(time).toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "short", year: "numeric" }),
    /** Without the year, for days around today. */
    dayMonth: (time: number) =>
      new Date(time).toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long" }),
    month: (time: number) => new Date(time).toLocaleDateString(locale, { month: "long", year: "numeric" }),
    /** A difference with its sign, e.g. "+0.5 kg". */
    change: (value: number, unit: string) =>
      `${value.toLocaleString(locale, { maximumFractionDigits: 1, signDisplay: "exceptZero" })} ${unit}`,
    clockTime: (time: number) => new Date(time).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" }),
    weekday: (time: number) => new Date(time).toLocaleDateString(locale, { weekday: "short" }),

    monthShort: (time: number) => new Date(time).toLocaleDateString(locale, { month: "short" }),

    /** 0 is January. */
    monthName: (month: number) => new Date(2001, month, 1).toLocaleDateString(locale, { month: "long" }),
    /** 0 is Monday; 1 January 2001 was one. */
    weekdayName: (day: number) => new Date(2001, 0, 1 + day).toLocaleDateString(locale, { weekday: "long" }),
  };
}
