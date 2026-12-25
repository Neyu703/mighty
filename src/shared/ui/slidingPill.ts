/** Width the segment highlight is drawn at before it is scaled to the chosen button. */
const BASE_PX = 100;
const SELECTED = '[aria-checked="true"], [aria-current="page"]';

/**
 * Ref of a row of choices: tells the styles where the chosen one is, so one highlight can glide
 * there with a transform alone. A new choice mid-way simply carries on from where it is.
 */
export function slidingPill(row: HTMLElement | null): (() => void) | undefined {
  if (!row) {
    return undefined;
  }
  let frame = 0;
  const place = () => {
    const chosen = row.querySelector<HTMLElement>(SELECTED);
    if (!chosen?.offsetWidth) {
      row.classList.remove("pill", "pill--moves");
      return;
    }
    // The class makes the row the offset parent, so it has to be there before anything is measured
    const first = !row.classList.contains("pill");
    row.classList.add("pill");
    row.style.setProperty("--pill-x", `${chosen.offsetLeft}px`);
    row.style.setProperty("--pill-w", `${chosen.offsetWidth}px`);
    row.style.setProperty("--pill-scale", String(chosen.offsetWidth / BASE_PX));
    if (first) {
      // The first placing must not glide in from the left edge
      frame = requestAnimationFrame(() => row.classList.add("pill--moves"));
    }
  };
  const chosen = new MutationObserver(place);
  chosen.observe(row, { subtree: true, childList: true, attributeFilter: ["aria-checked", "aria-current"] });
  const size = new ResizeObserver(place);
  size.observe(row);
  row.querySelectorAll("button").forEach((button) => size.observe(button));
  place();
  return () => {
    cancelAnimationFrame(frame);
    chosen.disconnect();
    size.disconnect();
  };
}
