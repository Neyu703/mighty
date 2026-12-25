import { useLayoutEffect, useRef, type RefObject } from "react";

const DURATION_MS = 180;

/** The app's motion setting and the system's both switch the movement off. */
const still = (): boolean =>
  document.documentElement.dataset["motion"] === "off" || matchMedia("(prefers-reduced-motion: reduce)").matches;

function fold(element: HTMLElement, closing: boolean): Animation {
  // The gap of the parent has to go too, or the neighbours jump when the element is removed
  const gap = Number.parseFloat(getComputedStyle(element.parentElement!).rowGap) || 0;
  const closed = { height: "0px", paddingBlock: "0px", marginTop: `${-gap}px`, opacity: 0 };
  const open = { height: `${element.offsetHeight}px`, opacity: 1 };
  return element.animate(closing ? [open, closed] : [closed, open], {
    duration: still() ? 0 : DURATION_MS,
    easing: "cubic-bezier(0.32, 0.72, 0, 1)",
    fill: closing ? "forwards" : "none",
  });
}

/** Animates the real height of an element that appears or is about to be removed. */
export function useCollapse<Element extends HTMLElement>(appear: boolean, leaving: boolean): RefObject<Element | null> {
  const ref = useRef<Element>(null);
  const appears = useRef(appear);
  useLayoutEffect(() => {
    if (appears.current) {
      fold(ref.current!, false);
    }
  }, []);
  useLayoutEffect(() => {
    if (!leaving) {
      return undefined;
    }
    const animation = fold(ref.current!, true);
    return () => animation.cancel();
  }, [leaving]);
  return ref;
}
