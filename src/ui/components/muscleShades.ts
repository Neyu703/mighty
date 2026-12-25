import type { HeatLevel } from "../../data/insights";

/** How one muscle of the figure is painted. */
export type Shade = "idle" | "primary" | "secondary" | `heat${HeatLevel}`;

/** One hue from faint to strong for the heat map: on a light ground it darkens, on a dark one it brightens. */
export const SHADES: Record<"light" | "dark", Record<Shade, string>> = {
  light: {
    idle: "#c4c4cb",
    primary: "#ff3b30",
    secondary: "#ffb340",
    heat1: "#f7b7a8",
    heat2: "#ee806c",
    heat3: "#d9453a",
    heat4: "#9c1c22",
  },
  dark: {
    idle: "#55555e",
    primary: "#ff453a",
    secondary: "#ffb340",
    heat1: "#8a4a4a",
    heat2: "#c0493f",
    heat3: "#f4583f",
    heat4: "#ff9b72",
  },
};

export const shadeMode = (): "light" | "dark" =>
  document.documentElement.dataset.theme === "light" ? "light" : "dark";
