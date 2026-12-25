// Everything the start animation can be tuned with; to replace the animation, replace this folder
export const SPLASH = {
  /** Shortest time on screen in milliseconds, matching the timeline in splash.scss. */
  playMs: 1100,
  /** Fade into the app. */
  leaveMs: 280,
  /** The app is shown after this even when it has not rendered; below the start failure screen. */
  capMs: 4000,
  /** Background of the iOS launch image; must equal --bg of the dark theme. */
  background: "#22272d",
};

/** Portrait iPhone screens as [width, height, pixel ratio]; iOS only takes an image that matches exactly. */
export const SCREENS: [width: number, height: number, ratio: number][] = [
  [440, 956, 3],
  [430, 932, 3],
  [428, 926, 3],
  [420, 912, 3],
  [414, 896, 3],
  [414, 896, 2],
  [414, 736, 3],
  [402, 874, 3],
  [393, 852, 3],
  [390, 844, 3],
  [375, 812, 3],
  [375, 667, 2],
];
