/**
 * Marks the page while something points at it without touching, a mouse or a pen, which is when hover looks
 * show (see styles/_hover.scss). A finger takes the mark away, as browsers leave the last tapped thing hovered.
 */
export function watchHover(): void {
  const root = document.documentElement;
  const points = (event: PointerEvent) => event.pointerType === "mouse" || event.pointerType === "pen";
  addEventListener("pointerover", (event) => root.toggleAttribute("data-hover", points(event)), true);
  // A pen that is lifted out of reach, or a pointer that leaves the window
  addEventListener("pointerout", (event) => event.relatedTarget === null && root.removeAttribute("data-hover"), true);
}
