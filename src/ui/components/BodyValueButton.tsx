import { useState, type ReactNode } from "react";
import type { BodyKind } from "../../data/body";
import { BodyEntryDialog } from "./BodyEntryDialog";

interface BodyValueButtonProps {
  kind: BodyKind;
  className: string;
  /** Name for screen readers, where the text on the button does not say what it enters. */
  label?: string;
  children: ReactNode;
}

/** Enters a measurement right where a result lacks it; it lands in the body log like any other entry. */
export function BodyValueButton({ kind, className, label, children }: BodyValueButtonProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className} aria-label={label} onClick={() => setOpen(true)}>
        {children}
      </button>
      {open && <BodyEntryDialog kind={kind} onClose={() => setOpen(false)} />}
    </>
  );
}
