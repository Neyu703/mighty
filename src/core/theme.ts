/** Everything about the look that a person can choose; applied as CSS variables. */
export interface ThemeColours {
  background: string;
  surface: string;
  field: string;
  text: string;
  accent: string;
  done: string;
  rest: string;
  warning: string;
}

export type ColourKey = keyof ThemeColours;

export interface Theme {
  id: string;
  name: string;
  colours: ThemeColours;
}

export const PRESETS: Theme[] = [
  {
    id: "slate",
    name: "Slate",
    colours: {
      background: "#22272d",
      surface: "#2b3138",
      field: "#1a1e23",
      text: "#f5f7fa",
      accent: "#5aaaf7",
      done: "#5fca78",
      rest: "#5aaaf7",
      warning: "#ffab3d",
    },
  },
  {
    id: "midnight",
    name: "Midnight",
    colours: {
      background: "#000000",
      surface: "#141416",
      field: "#222226",
      text: "#ffffff",
      accent: "#ff7a45",
      done: "#3ddc84",
      rest: "#ff7a45",
      warning: "#ffd23f",
    },
  },
  {
    id: "paper",
    name: "Paper",
    colours: {
      background: "#f3f2ee",
      surface: "#ffffff",
      field: "#e6e4dd",
      text: "#15171c",
      accent: "#2556c9",
      done: "#1d7a39",
      rest: "#2556c9",
      warning: "#9a5200",
    },
  },
  {
    id: "plum",
    name: "Plum",
    colours: {
      background: "#241c2b",
      surface: "#2f2538",
      field: "#1a1420",
      text: "#f7f2fb",
      accent: "#c79bff",
      done: "#63d6b0",
      rest: "#ff9ecb",
      warning: "#ffbd59",
    },
  },
  {
    id: "moss",
    name: "Moss",
    colours: {
      background: "#1d2420",
      surface: "#27302a",
      field: "#141a16",
      text: "#eef5ee",
      accent: "#d7e36b",
      done: "#62c98f",
      rest: "#7fc8ff",
      warning: "#ffa94d",
    },
  },
];

export const SYSTEM_THEME = "system";

/** The theme to show; "system" follows the phone between the default dark and light presets. */
export function resolveTheme(id: string, custom: Theme[], prefersDark: boolean): Theme {
  const wanted = id === SYSTEM_THEME ? (prefersDark ? "slate" : "paper") : id;
  return [...custom, ...PRESETS].find((theme) => theme.id === wanted) ?? PRESETS[0]!;
}

const channels = (hex: string): number[] => [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16));

/** Relative luminance as defined by WCAG. */
export function luminance(hex: string): number {
  const [red, green, blue] = channels(hex).map((value) => {
    const share = value / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red! + 0.7152 * green! + 0.0722 * blue!;
}

export function contrast(first: string, second: string): number {
  const [low, high] = [luminance(first), luminance(second)].sort((a, b) => a - b);
  return (high! + 0.05) / (low! + 0.05);
}

/** Black or white, whichever reads better on the colour. */
export const inkOn = (hex: string): string =>
  contrast(hex, "#000000") >= contrast(hex, "#ffffff") ? "#000000" : "#ffffff";

export const isDark = (theme: Theme): boolean => luminance(theme.colours.background) < 0.2;

const MINIMUM: Partial<Record<ColourKey, number>> = { text: 4.5, accent: 3, done: 3, rest: 3, warning: 3 };

/** Colours that are hard to read on the background or the surface. */
export function unreadable(colours: ThemeColours): ColourKey[] {
  return (Object.entries(MINIMUM) as [ColourKey, number][])
    .filter(([key, needed]) =>
      [colours.background, colours.surface].some((ground) => contrast(colours[key], ground) < needed),
    )
    .map(([key]) => key);
}

const mix = (from: string, to: string, share: number): string =>
  `#${channels(from)
    .map((value, index) => Math.round(value + (channels(to)[index]! - value) * share))
    .map((value) => value.toString(16).padStart(2, "0"))
    .join("")}`;

/** Moves every unreadable colour towards black or white until it reads. */
export function makeReadable(colours: ThemeColours): ThemeColours {
  const fixed = { ...colours };
  for (const key of unreadable(colours)) {
    const target = inkOn(colours.background);
    for (let share = 0.05; share <= 1 && unreadable(fixed).includes(key); share += 0.05) {
      fixed[key] = mix(colours[key], target, Math.min(1, share));
    }
  }
  return fixed;
}

/** The CSS variables of a theme. */
export function themeVariables(theme: Theme): Record<string, string> {
  const { colours } = theme;
  const see = (colour: string, percent: number) => `color-mix(in srgb, ${colour} ${percent}%, transparent)`;
  return {
    "--bg": colours.background,
    "--surface": colours.surface,
    "--surface-raised": colours.surface,
    "--field": colours.field,
    "--label": colours.text,
    "--label-secondary": see(colours.text, 68),
    "--label-tertiary": see(colours.text, 38),
    "--separator": see(colours.text, 13),
    "--fill": see(colours.text, 9),
    "--fill-strong": see(colours.text, 20),
    "--bar": see(colours.surface, 90),
    "--tint": colours.accent,
    "--tint-wash": see(colours.accent, 18),
    "--on-tint": inkOn(colours.accent),
    "--green": colours.done,
    "--on-green": inkOn(colours.done),
    "--green-wash": see(colours.done, 17),
    "--rest": colours.rest,
    "--rest-wash": see(colours.rest, 22),
    "--orange": colours.warning,
    "--red": isDark(theme) ? "#ff7a72" : "#c50013",
  };
}

const COLOUR_KEYS = Object.keys(PRESETS[0]!.colours) as ColourKey[];

/** @returns the theme when name and colours are usable, else null */
export function parseTheme(value: unknown): Theme | null {
  const { id, name, colours } = (value ?? {}) as { id?: unknown; name?: unknown; colours?: Record<string, unknown> };
  if (
    typeof id !== "string" ||
    typeof name !== "string" ||
    !colours ||
    !COLOUR_KEYS.every((key) => /^#[0-9a-f]{6}$/i.test(String(colours[key])))
  ) {
    return null;
  }
  return {
    id,
    name: name.slice(0, 40),
    colours: Object.fromEntries(COLOUR_KEYS.map((key) => [key, String(colours[key])])) as unknown as ThemeColours,
  };
}

export function writeThemeFile(theme: Theme): string {
  return JSON.stringify({ app: "mighty-theme", name: theme.name, colours: theme.colours });
}

/** @returns the theme of a shared file, or null when it is none */
export function readThemeFile(text: string, id: string): Theme | null {
  try {
    const parsed = JSON.parse(text) as { app?: string } | null;
    return parsed?.app === "mighty-theme" ? parseTheme({ ...parsed, id }) : null;
  } catch {
    return null;
  }
}
