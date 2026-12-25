/** A workout as a picture, drawn on the device in the colours of the current theme. */
export interface Card {
  title: string;
  subtitle: string;
  stats: { label: string; value: string }[];
  lines: { name: string; detail: string }[];
  /** Below the list, e.g. the number of new records; empty for none. */
  footer: string;
}

const WIDTH = 1080;
const PAD = 72;
const LINE = 84;

export function drawCard(card: Card): Promise<Blob> {
  const style = getComputedStyle(document.documentElement);
  const colour = (name: string) => style.getPropertyValue(name).trim();
  const family = getComputedStyle(document.body).fontFamily;
  const canvas = document.createElement("canvas");
  const listTop = 480;
  canvas.width = WIDTH;
  canvas.height = listTop + card.lines.length * LINE + (card.footer ? 2 * LINE : LINE) + PAD;
  const context = canvas.getContext("2d")!;

  const write = (
    text: string,
    x: number,
    y: number,
    size: number,
    ink: string,
    weight = 400,
    max = WIDTH - 2 * PAD,
  ) => {
    context.font = `${weight} ${size}px ${family}`;
    context.fillStyle = colour(ink);
    let shown = text;
    while (shown.length > 1 && context.measureText(shown).width > max) {
      shown = `${shown.slice(0, -2).trimEnd()}…`;
    }
    context.fillText(shown, x, y);
    return context.measureText(shown).width;
  };

  context.fillStyle = colour("--bg");
  context.fillRect(0, 0, canvas.width, canvas.height);
  write(card.title, PAD, PAD + 64, 68, "--label", 700);
  write(card.subtitle, PAD, PAD + 124, 36, "--label-secondary");

  const column = (WIDTH - 2 * PAD) / Math.max(1, card.stats.length);
  context.fillStyle = colour("--surface");
  context.beginPath();
  context.roundRect(PAD - 24, 250, WIDTH - 2 * PAD + 48, 170, 28);
  context.fill();
  card.stats.forEach(({ label, value }, index) => {
    const x = PAD + index * column;
    write(label, x, 310, 32, "--label-secondary", 400, column - 16);
    write(value, x, 380, 56, "--label", 700, column - 16);
  });

  card.lines.forEach(({ name, detail }, index) => {
    const y = listTop + index * LINE + 32;
    context.textAlign = "right";
    const taken = write(detail, WIDTH - PAD, y, 36, "--label-secondary", 400, 400);
    context.textAlign = "left";
    write(name, PAD, y, 38, "--label", 600, WIDTH - 2 * PAD - taken - 32);
  });

  const end = listTop + card.lines.length * LINE + 48;
  if (card.footer) {
    write(card.footer, PAD, end, 42, "--green", 700);
  }
  write("Mighty", PAD, canvas.height - PAD, 32, "--tint", 700);

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("no image"))), "image/png"),
  );
}
