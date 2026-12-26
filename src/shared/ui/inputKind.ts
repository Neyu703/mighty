/** Keys that move the focus, on a hardware keyboard only. */
const MOVES = new Set(["Tab", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"]);
/** Keys that also count outside of fields; inside one, a phone's keyboard sends them too. */
const PRESSES = new Set(["Enter", " ", "Escape"]);

/**
 * Marks the page while a keyboard is in use, which is when focus rings show (see --ring). Browsers also
 * draw them for a focus the app moves itself after a tap.
 */
export function watchInputKind(): void {
  const root = document.documentElement;
  const keyed = (event: KeyboardEvent) => {
    const inField = (event.target as Element).matches("input, textarea");
    if (MOVES.has(event.key) || (!inField && PRESSES.has(event.key))) {
      root.dataset.keyboard = "";
    }
  };
  addEventListener("keydown", keyed, true);
  addEventListener("pointerdown", () => delete root.dataset.keyboard, true);
}
