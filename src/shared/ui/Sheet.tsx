import { useCallback, useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { leavesAsSheet } from "./leave";
import { Icon, type IconName } from "./Icon";
import { showModal } from "./showModal";
import { useReturnFocus } from "./useReturnFocus";

/** Drag distance from which releasing closes the sheet. */
const DISMISS_PX = 120;
/** A quick flick closes it too, in pixels per millisecond. */
const FLING = 0.6;
const LEAVE_MS = 220;
/** Share of the width from which letting go of an edge swipe closes the sheet. */
const SWIPE_SHARE = 0.3;

interface SheetProps {
  title: string;
  /** Name of the dialog for screen readers, where the title changes all the time. */
  label?: string | undefined;
  /** Shown in place of the title, e.g. one that can be tapped. */
  heading?: ReactNode;
  /** A second, small line under the title. */
  subtitle?: string;
  onClose: () => void;
  /** Icon of the close button. */
  closeIcon?: IconName;
  closeLabel: string;
  action?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  /** Returning false keeps the sheet open, to ask first. */
  canClose?: () => boolean;
  /** A sheet with a handle that can be pulled down. */
  draggable?: boolean;
  /** A page one level deeper: comes in from the side instead of from below. */
  push?: boolean;
}

/** Modal page that slides up; nested sheets stack in the browser's top layer. */
export function Sheet({
  title,
  label,
  heading,
  subtitle,
  onClose,
  closeIcon = "back",
  closeLabel,
  action,
  children,
  footer,
  canClose,
  draggable,
  push,
}: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const start = useRef<number | null>(null);
  const startedAt = useRef(0);
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    const dialog = ref.current;
    showModal(dialog);
    return () => dialog?.close();
  }, []);
  useReturnFocus();

  const body = useRef<HTMLDivElement>(null);
  // Always the newest one, for the listeners that are only added once
  const leaveRef = useRef<() => void>(() => undefined);

  const leave = () => {
    if (canClose && !canClose()) {
      ref.current!.style.translate = "";
      return;
    }
    setLeaving(true);
    setTimeout(onClose, LEAVE_MS);
  };

  const drag = (event: PointerEvent<HTMLElement>) => {
    const dialog = ref.current!;
    if (start.current === null) {
      return;
    }
    dialog.style.translate = `0 ${Math.max(0, event.clientY - start.current)}px`;
  };
  const release = (event: PointerEvent<HTMLElement>) => {
    if (start.current === null) {
      return;
    }
    const distance = event.clientY - start.current;
    const fling = distance > 20 && distance / (event.timeStamp - startedAt.current) > FLING;
    start.current = null;
    const dialog = ref.current!;
    dialog.style.transition = "";
    if (event.type !== "pointercancel" && (distance > DISMISS_PX || fling)) {
      leave();
    } else {
      dialog.style.translate = "";
    }
  };

  leaveRef.current = leave;

  // With the list at its top, pulling down anywhere drags the sheet; touch events, because only
  // they can keep the browser from scrolling once the finger has started to pull
  useEffect(() => {
    const list = body.current!;
    if (!draggable) {
      return undefined;
    }
    let from: { x: number; y: number; time: number } | null = null;
    let pulling = false;
    const begin = (event: TouchEvent) => {
      const touch = event.touches[0]!;
      if (from && pulling) {
        // A second finger ends the pull, it wants to zoom
        ref.current!.style.transition = "";
        ref.current!.style.translate = "";
      }
      pulling = false;
      const own = (event.target as Element).closest("dialog") === ref.current;
      from =
        own && event.touches.length === 1 && list.scrollTop <= 0
          ? { x: touch.clientX, y: touch.clientY, time: event.timeStamp }
          : null;
    };
    const move = (event: TouchEvent) => {
      if (!from) {
        return;
      }
      const touch = event.touches[0]!;
      const down = touch.clientY - from.y;
      if (!pulling) {
        const sideways = Math.abs(touch.clientX - from.x);
        if (down <= 0 || sideways > down) {
          // Scrolling or swiping a row: leave this touch alone for good
          if (down < -8 || sideways > 8) {
            from = null;
          }
          return;
        }
        pulling = true;
        ref.current!.style.transition = "none";
      }
      event.preventDefault();
      ref.current!.style.translate = `0 ${Math.max(0, down)}px`;
    };
    const end = (event: TouchEvent) => {
      if (!from || !pulling) {
        from = null;
        return;
      }
      const down = event.changedTouches[0]!.clientY - from.y;
      const fling = down > 20 && down / (event.timeStamp - from.time) > FLING;
      from = null;
      const dialog = ref.current!;
      dialog.style.transition = "";
      if (event.type === "touchend" && (down > DISMISS_PX || fling)) {
        leaveRef.current();
      } else {
        dialog.style.translate = "";
      }
    };
    list.addEventListener("touchstart", begin, { passive: true });
    list.addEventListener("touchmove", move, { passive: false });
    list.addEventListener("touchend", end);
    list.addEventListener("touchcancel", end);
    return () => {
      list.removeEventListener("touchstart", begin);
      list.removeEventListener("touchmove", move);
      list.removeEventListener("touchend", end);
      list.removeEventListener("touchcancel", end);
    };
  }, [draggable]);

  // Swiping in from the left edge goes back, following the finger
  const swipeStart = useRef<number | null>(null);
  const swipe = (event: PointerEvent<HTMLElement>) => {
    if (swipeStart.current !== null) {
      ref.current!.style.translate = `${Math.max(0, event.clientX - swipeStart.current)}px 0`;
    }
  };
  const swiped = (event: PointerEvent<HTMLElement>) => {
    if (swipeStart.current === null) {
      return;
    }
    const dialog = ref.current!;
    const distance = event.clientX - swipeStart.current;
    swipeStart.current = null;
    dialog.style.transition = "";
    if (event.type === "pointerup" && distance > dialog.offsetWidth * SWIPE_SHARE) {
      dialog.style.translate = "100% 0";
      setTimeout(onClose, LEAVE_MS);
    } else {
      dialog.style.translate = "";
    }
  };

  const attach = useCallback((node: HTMLDialogElement | null) => {
    ref.current = node;
    return leavesAsSheet(node);
  }, []);
  return (
    <dialog
      ref={attach}
      tabIndex={-1}
      className={`sheet${draggable ? " sheet--handle" : ""}${push ? " sheet--push" : ""}${leaving ? " sheet--leaving" : ""}`}
      aria-label={label ?? title}
      onCancel={(event) => {
        // React lets the Escape of a nested dialog bubble up to here
        if (event.target !== ref.current) {
          return;
        }
        event.preventDefault();
        leave();
      }}
    >
      <header
        className="sheet__bar"
        onPointerDown={(event) => {
          const pressed = event.target as HTMLElement;
          // A dialog opened from the bar is its DOM child; a press on it must not grab the sheet
          if (draggable && pressed.closest("dialog") === ref.current && !pressed.closest("button")) {
            start.current = event.clientY;
            startedAt.current = event.timeStamp;
            event.currentTarget.setPointerCapture(event.pointerId);
            ref.current!.style.transition = "none";
          }
        }}
        onPointerMove={drag}
        onPointerUp={release}
        onPointerCancel={release}
      >
        <button type="button" className="iconButton" aria-label={closeLabel} title={closeLabel} onClick={leave}>
          <Icon name={closeIcon} />
        </button>
        <h2 className="sheet__title">
          {heading ?? title}
          {subtitle && <small>{subtitle}</small>}
        </h2>
        <div className="sheet__action">{action}</div>
      </header>
      <div ref={body} className="sheet__body">
        {children}
      </div>
      {!draggable && (
        <div
          className="sheet__edge"
          aria-hidden="true"
          onPointerDown={(event) => {
            swipeStart.current = event.clientX;
            event.currentTarget.setPointerCapture(event.pointerId);
            ref.current!.style.transition = "none";
          }}
          onPointerMove={swipe}
          onPointerUp={swiped}
          onPointerCancel={swiped}
        />
      )}
      {footer && <footer className="sheet__footer">{footer}</footer>}
    </dialog>
  );
}
