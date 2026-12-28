/**
 * Puts the settings of all features together. A new setting is one entry in its feature's file under
 * src/settings; a new feature adds its section to SETTING_SECTIONS. Type, default and validation follow
 * from there; where a row shows up is decided in src/settings/pages.ts.
 */
import { appearance } from "../settings/appearance";
import type { Field, Section } from "../settings/define";
import { away } from "../settings/away";
import { general } from "../settings/general";
import { gyms } from "../settings/gyms";
import { insights } from "../settings/insights";
import { plates } from "../settings/plates";
import { profile } from "../settings/profile";
import { warmup } from "../settings/warmup";
import { startup } from "../settings/startup";
import { suggestions } from "../settings/suggestions";
import { training } from "../settings/training";
import { weekPlan } from "../settings/weekPlan";
import { PRESETS, SYSTEM_THEME } from "./theme";

const REGISTERED = [
  training,
  plates,
  warmup,
  suggestions,
  gyms,
  insights,
  appearance,
  profile,
  general,
  startup,
  weekPlan,
  away,
] as const;

type ValuesOf<Entry> =
  Entry extends Section<infer Fields>
    ? { [Key in keyof Fields]: Fields[Key] extends Field<infer Value> ? Value : never }
    : never;

type Intersect<Union> = (Union extends unknown ? (part: Union) => void : never) extends (all: infer All) => void
  ? All
  : never;

export type Settings = Intersect<ValuesOf<(typeof REGISTERED)[number]>>;

/** The sections with the field types widened, for code that walks over all of them. */
export const SETTING_SECTIONS = REGISTERED as unknown as readonly Section<Record<string, Field<unknown>>>[];

const FIELDS = SETTING_SECTIONS.flatMap((section) => Object.entries(section.fields));

export const DEFAULT_SETTINGS = Object.fromEntries(FIELDS.map(([key, field]) => [key, field.initial])) as Settings;

const OLD_THEMES: Record<string, string> = { dark: "slate", light: PRESETS[2]!.id, auto: SYSTEM_THEME };

/**
 * Brings stored or imported settings of any earlier version up to the current shape. Unusable values
 * are ignored, unknown keys are kept for newer versions.
 */
export function upgradeSettings(
  stored: Partial<Settings> & { theme?: string } = {},
  base: Settings = DEFAULT_SETTINGS,
): Settings {
  const { theme, ...values } = stored;
  const result: Record<string, unknown> = {
    ...base,
    ...(theme === undefined ? {} : { themeId: OLD_THEMES[theme] ?? DEFAULT_SETTINGS.themeId }),
    ...values,
  };
  for (const [key, field] of FIELDS) {
    const parsed = field.parse(result[key]);
    result[key] = parsed === undefined ? (base as unknown as Record<string, unknown>)[key] : parsed;
  }
  return result as Settings;
}
