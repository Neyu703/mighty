/**
 * Exit animations for surfaces React removes at once: a copy without any behaviour stays behind for a
 * moment and moves out. Used as a ref, so every way of closing gets it without a timer at each call site.
 */
const EXIT_MS = 160;
const EASE_IN = "cubic-bezier(0.4, 0, 1, 1)";

export const prefersStill = (): boolean =>
  document.documentElement.dataset["motion"] === "off" || matchMedia("(prefers-reduced-motion: reduce)").matches;

function copyOf(node: HTMLElement): HTMLElement {
  const box = node.getBoundingClientRect();
  // A div, because a copied dialog would be hidden without being opened again
  const copy = document.createElement("div");
  copy.className = `${node.className} ghost`;
  copy.inert = true;
  copy.setAttribute("aria-hidden", "true");
  copy.append(...node.cloneNode(true).childNodes);
  Object.assign(copy.style, {
    top: `${box.top}px`,
    left: `${box.left}px`,
    width: `${box.width}px`,
    height: `${box.height}px`,
  });
  return copy;
}

function leave(node: HTMLElement, to: Keyframe, dimmed: boolean): void {
  if (prefersStill() || !node.isConnected) {
    return;
  }
  // Inside the dialog that stays open, otherwise the top layer would cover the copy
  const host = [...document.querySelectorAll("dialog[open]")].filter((dialog) => dialog !== node).at(-1);
  const parent = host ?? node.parentElement!;
  const copy = copyOf(node);
  const layers = [copy];
  if (dimmed) {
    const shade = document.createElement("div");
    shade.className = "ghost ghost--shade";
    layers.unshift(shade);
  }
  const scrolled = [...node.querySelectorAll("*")].map((element) => element.scrollTop);
  parent.append(...layers);
  [...copy.querySelectorAll("*")].forEach((element, index) => (element.scrollTop = scrolled[index]!));
  const options: KeyframeAnimationOptions = { duration: EXIT_MS, easing: EASE_IN, fill: "forwards" };
  copy.animate([{}, to], options);
  if (dimmed) {
    layers[0]!.animate([{}, { opacity: 0 }], options);
  }
  setTimeout(() => layers.forEach((layer) => layer.remove()), EXIT_MS);
}

const leaving =
  (to: Keyframe, dimmed = false) =>
  (node: HTMLElement | null): (() => void) | undefined =>
    node ? () => leave(node, to, dimmed) : undefined;

/** An option card goes down a little while the shade behind it lifts. */
const asCard = leaving({ transform: "translateY(24px)", opacity: 0 }, true);
const asPopover = leaving({ transform: "scale(0.95)", opacity: 0 });
export const leavesAsCard = (node: HTMLElement | null): (() => void) | undefined =>
  node?.classList.contains("prompt--popover") ? asPopover(node) : asCard(node);
export const leavesAsPad = leaving({ transform: "translateY(100%)", opacity: 0 });
export const leavesAsToast = leaving({ transform: "translateY(12px)", opacity: 0 });
/** For a sheet that is removed without having slid out first. */
export const leavesAsSheet = (node: HTMLElement | null): (() => void) | undefined =>
  node
    ? () => {
        if (!node.classList.contains("sheet--leaving")) {
          leave(
            node,
            { transform: node.classList.contains("sheet--push") ? "translateX(100%)" : "translateY(100%)" },
            false,
          );
        }
      }
    : undefined;
