import { useLayoutEffect, useRef, type PointerEvent, type ReactNode } from "react";

/** Movement from which a touch counts as a swipe and no longer as a tap. */
const SLOP_PX = 10;
/** Share of the width from which letting go removes the row. */
const COMMIT_SHARE = 0.45;
/** A quick flick removes it too, in pixels per millisecond. */
const FLING = 0.6;
const SNAP_MS = 180;

interface SwipeRowProps {
  /** Shown in the area that opens up. */
  label: string;
  onRemove: () => void;
  /** The row is collapsing; if that is called off, it slides back. */
  leaving: boolean;
  children: ReactNode;
}

interface Gesture {
  x: number;
  y: number;
  time: number;
  swiping: boolean;
}

/** A row that can be swiped to the left to remove it; scrolling up and down stays with the browser. */
export function SwipeRow({ label, onRemove, leaving, children }: SwipeRowProps) {
  const content = useRef<HTMLDivElement>(null);
  const under = useRef<HTMLSpanElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const swiped = useRef(false);

  const place = (offset: number, glide: boolean) => {
    const transition = glide ? `all ${SNAP_MS}ms var(--ease)` : "none";
    Object.assign(content.current!.style, { transition, translate: offset ? `${-offset}px 0` : "" });
    Object.assign(under.current!.style, { transition, width: `${offset}px` });
  };

  const left = useRef(leaving);
  useLayoutEffect(() => {
    if (left.current && !leaving) {
      place(0, true);
    }
    left.current = leaving;
  }, [leaving]);

  const move = (event: PointerEvent<HTMLElement>) => {
    const current = gesture.current;
    if (!current) {
      return;
    }
    const left = current.x - event.clientX;
    if (!current.swiping) {
      if (left < SLOP_PX || Math.abs(event.clientY - current.y) > left) {
        return;
      }
      current.swiping = true;
      swiped.current = true;
      content.current!.setPointerCapture(event.pointerId);
    }
    place(Math.max(0, left), false);
  };

  const end = (event: PointerEvent<HTMLElement>) => {
    const current = gesture.current;
    gesture.current = null;
    if (!current?.swiping) {
      return;
    }
    const left = current.x - event.clientX;
    const width = content.current!.offsetWidth;
    const flung = left > 40 && left / (event.timeStamp - current.time) > FLING;
    if (event.type === "pointerup" && (left > width * COMMIT_SHARE || flung)) {
      place(width, true);
      setTimeout(onRemove, SNAP_MS);
    } else {
      place(0, true);
    }
  };

  return (
    <div className="swipeRow">
      <span ref={under} className="swipeRow__under" aria-hidden="true">
        {label}
      </span>
      <div
        ref={content}
        className="swipeRow__content"
        onPointerDown={(event) => {
          swiped.current = false;
          if (event.isPrimary) {
            gesture.current = { x: event.clientX, y: event.clientY, time: event.timeStamp, swiping: false };
          }
        }}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
        // The button under the finger must not act on the end of a swipe
        onClickCapture={(event) => {
          if (swiped.current) {
            swiped.current = false;
            event.stopPropagation();
          }
        }}
      >
        {children}
      </div>
    </div>
  );
}
