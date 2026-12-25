import { PRESETS, SYSTEM_THEME, type Theme } from "./theme";
import type { Equipment } from "../data/muscles";
import type { SetType } from "../data/measurements";
import type { Language, WeightUnit } from "./types";

export interface Settings {
  unit: WeightUnit;
  language: Language;
  restSeconds: number;
  /** Own rest per set type; null uses the default rest. */
  restByType: Partial<Record<SetType, number>>;
  autoRest: boolean;
  sound: boolean;
  keepAwake: boolean;
  showPrevious: boolean;
  /** What "Next" does on the last field of a set. */
  nextAtEnd: "tick" | "close";
  suggestions: boolean;
  /** Fixed target range; 0 lets the app pick one from the last sets. */
  repMin: number;
  repMax: number;
  /** Own weight steps, in the chosen unit. */
  steps: Partial<Record<Equipment, number>>;
  themeId: string;
  customThemes: Theme[];
  textSize: "small" | "normal" | "large" | "huge";
  density: "compact" | "normal" | "roomy";
  corners: "square" | "soft" | "round";
  buttons: "match" | "pill" | "square";
  typeface: "system" | "rounded" | "serif" | "mono";
  motion: "full" | "calm" | "off";
  startTab: "workout" | "history" | "exercises";
  lastBackupAt: number | null;
}

export const DEFAULT_SETTINGS: Settings = {
  unit: "kg",
  language: "en",
  restSeconds: 120,
  restByType: {},
  autoRest: true,
  sound: true,
  keepAwake: true,
  showPrevious: true,
  nextAtEnd: "tick",
  suggestions: true,
  repMin: 0,
  repMax: 0,
  steps: {},
  themeId: "slate",
  customThemes: [],
  textSize: "normal",
  density: "normal",
  corners: "soft",
  buttons: "match",
  typeface: "system",
  motion: "full",
  startTab: "workout",
  lastBackupAt: null,
};

const OLD_THEMES: Record<string, string> = { dark: "slate", light: PRESETS[2]!.id, auto: SYSTEM_THEME };

/** Brings stored or imported settings of any earlier version up to the current shape. */
export function upgradeSettings(stored: Partial<Settings> & { theme?: string } = {}): Settings {
  const { theme, ...rest } = stored;
  return {
    ...DEFAULT_SETTINGS,
    ...(theme === undefined ? {} : { themeId: OLD_THEMES[theme] ?? DEFAULT_SETTINGS.themeId }),
    ...rest,
  };
}
