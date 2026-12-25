const PATHS = {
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
  timer: "M12 8v5l3 2M12 4a9 9 0 1 0 9 9M12 4V2",
};

export type IconName = keyof typeof PATHS;

export function Icon({ name }: { name: IconName }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
