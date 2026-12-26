import { useCallback, useEffect, useRef, type ReactNode } from "react";
import { leavesAsCard } from "./leave";
import { showModal } from "./showModal";
import { useReturnFocus } from "./useReturnFocus";

interface PromptProps {
  title: string;
  body?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  /** Opens at this element instead of at the bottom of the screen. */
  anchor?: HTMLElement | null;
}

const EDGE = 8;

/** Puts the dialog below its anchor, or above it where there is no room, and grows it from there. */
function placeAt(dialog: HTMLElement, anchor: HTMLElement): void {
  const from = anchor.getBoundingClientRect();
  const { offsetWidth: width, offsetHeight: height } = dialog;
  const below = from.bottom + EDGE + height <= window.innerHeight - EDGE;
  const placed = dialog.style.top
    ? Number.parseFloat(dialog.style.top)
    : below
      ? from.bottom + EDGE
      : from.top - EDGE - height;
  const top = Math.max(EDGE, Math.min(placed, window.innerHeight - EDGE - height));
  const centre = from.left + from.width / 2;
  const left = Math.min(Math.max(EDGE, centre - width / 2), window.innerWidth - width - EDGE);
  Object.assign(dialog.style, {
    top: `${top}px`,
    left: `${left}px`,
    transformOrigin: `${centre - left}px ${below ? "0" : "100%"}`,
  });
}

/** Small modal card for confirmations and option menus, anchored within thumb reach. */
export function Prompt({ title, body, onClose, children, anchor }: PromptProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    showModal(dialog);
    return () => dialog?.close();
  }, []);
  useReturnFocus(anchor);
  // After the dialog is shown, so that its size is known; again when the content changes its height
  useEffect(() => {
    const dialog = ref.current;
    if (!anchor || !dialog) {
      return undefined;
    }
    placeAt(dialog, anchor);
    const observer = new ResizeObserver(() => placeAt(dialog, anchor));
    observer.observe(dialog);
    return () => observer.disconnect();
  });
  const attach = useCallback((node: HTMLDialogElement | null) => {
    ref.current = node;
    return leavesAsCard(node);
  }, []);
  return (
    <dialog
      ref={attach}
      tabIndex={-1}
      className={anchor ? "prompt prompt--popover" : "prompt"}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => event.target === ref.current && onClose()}
    >
      <div className="prompt__card">
        <h2 className="prompt__title">{title}</h2>
        {body && <p className="prompt__body">{body}</p>}
        <div className="prompt__actions">{children}</div>
      </div>
    </dialog>
  );
}
