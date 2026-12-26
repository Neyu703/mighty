import { useEffect, useRef, type RefObject } from "react";

/**
 * Filling in a missing value takes the control that was used away. Focus and screen reader then move to
 * the element of the returned ref instead of falling back to the start of the page.
 * @param missing How many values are still missing.
 */
export function useFocusWhenFilled<Element extends HTMLElement>(missing: number): RefObject<Element | null> {
  const target = useRef<Element>(null);
  const before = useRef(missing);
  useEffect(() => {
    // Only where the used control is gone; one that stays gets the focus back by itself
    if (missing < before.current && document.activeElement === document.body) {
      target.current?.focus();
    }
    before.current = missing;
  }, [missing]);
  return target;
}
