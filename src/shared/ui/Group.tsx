import { useState, type ReactNode } from "react";
import { Icon } from "./Icon";

interface GroupProps {
  title?: string;
  /** A short explanation below. */
  hint?: string;
  /** Seldom needed: the content shows after a tap on the title. */
  folded?: boolean;
  /** Rows or a card. */
  children: ReactNode;
}

/** A headed block of rows, as on the phone's own settings. */
export function Group({ title, hint, folded, children }: GroupProps) {
  const [open, setOpen] = useState(!folded);
  return (
    <section className="group">
      {title &&
        (folded ? (
          <button type="button" className="group__fold" aria-expanded={open} onClick={() => setOpen(!open)}>
            {title}
            <Icon name="chevron" />
          </button>
        ) : (
          <h3 className="group__head">{title}</h3>
        ))}
      {open && (
        <>
          {children}
          {hint && <p className="hint">{hint}</p>}
        </>
      )}
    </section>
  );
}
