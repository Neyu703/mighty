const PATHS = {
  bulb: "M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3",
  drop: "M12 3.5c3 3.6 6 7 6 10.5a6 6 0 0 1-12 0c0-3.5 3-6.9 6-10.5",
  globe: "M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M3 12h18M12 3c5 5 5 13 0 18c-5-5-5-13 0-18",
  chart: "M5 20v-7M12 20V4M19 20v-11",
  person: "M12 4a4 4 0 1 0 0 8a4 4 0 0 0 0-8M5 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5",
  heart: "M12 20s-8-4.7-8-10.5A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.5c0 5.8-8 10.5-8 10.5",
  archive: "M4 5h16v4H4zM5.5 9v10h13V9M10 13h4",
  plate: "M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M12 9.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 0 0 0-5",
  info: "M12 11v6M12 7.5h.01M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18",
  workout: "M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11",
  history: "M4 12a8 8 0 1 0 2.3-5.6M4 4v3h3M12 8v4.5l3 1.8",
  exercises: "M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01",
  settings: "M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4",
  check: "M5 12.5l4.5 4.5L19 7.5",
  plus: "M12 5v14M5 12h14",
  close: "M6 6l12 12M18 6L6 18",
  down: "M6 9l6 6 6-6",
  back: "M15 5l-7 7 7 7",
  chevron: "M9 5l7 7-7 7",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  erase: "M9 6h11v12H9l-6-6zM12 9.5l5 5M17 9.5l-5 5",
  pin: "M9 4h6l-1 6 3 3v2H7v-2l3-3zM12 15v5",
  star: "M12 4l2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.6-4.8 2.6.9-5.4-3.9-3.8 5.4-.8z",
  play: "M8 5l11 7-11 7z",
  swap: "M4 8h13M13.5 4.5L17 8l-3.5 3.5M20 16H7M10.5 12.5L7 16l3.5 3.5",
  pause: "M9 5v14M15 5v14",
  sick: "M14 14.5V6a2 2 0 0 0-4 0v8.5a4 4 0 1 0 4 0M12 10v7",
  injured: "M9.5 4h5v5.5H20v5h-5.5V20h-5v-5.5H4v-5h5.5z",
  travel: "M4 8.5h16V19H4zM9 8.5V5h6v3.5",
  timer: "M12 8v5l3 2M12 4a9 9 0 1 0 9 9M12 4V2",
};

export type IconName = keyof typeof PATHS;

export function Icon({ name }: { name: IconName }) {
  return (
    <svg className={`icon icon--${name}`} viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
