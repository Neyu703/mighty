/** A shared theme: its colours plus every appearance setting, so it restores the whole look. */
import { appearance } from "../settings/appearance";
import type { Field } from "../settings/define";
import type { Settings } from "./settings";
import { parseTheme, type Theme } from "./theme";

const APP = "mighty-theme";

/** Every appearance setting with a row; themes themselves are handled separately. */
const LOOK = Object.entries(appearance.fields as Record<string, Field<unknown>>).filter(
  ([, field]) => field.rows.length > 0,
);

export function writeThemeFile(theme: Theme, settings: Settings): string {
  const values = settings as unknown as Record<string, unknown>;
  const look = Object.fromEntries(LOOK.map(([key]) => [key, values[key]]));
  return JSON.stringify({ app: APP, name: theme.name, colours: theme.colours, look });
}

export interface SharedTheme {
  theme: Theme;
  /** Empty for files of earlier versions, which leave the look as it is. */
  look: Partial<Settings>;
}

/** @returns null when the text is no theme file; unusable look values become the defaults */
export function readThemeFile(text: string, id: string): SharedTheme | null {
  try {
    const parsed = JSON.parse(text) as { app?: string; look?: Record<string, unknown> } | null;
    const theme = parsed?.app === APP ? parseTheme({ ...parsed, id }) : null;
    if (!theme) {
      return null;
    }
    const stored = parsed!.look;
    const look = stored ? LOOK.map(([key, field]) => [key, field.parse(stored[key]) ?? field.initial]) : [];
    return { theme, look: Object.fromEntries(look) as Partial<Settings> };
  } catch {
    return null;
  }
}
