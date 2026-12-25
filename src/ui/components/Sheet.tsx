import { useEffect, useRef, type ReactNode } from "react";
import { useMessages } from "../../i18n";
import { Icon, type IconName } from "./Icon";

interface SheetProps {
  title: string;
  onClose: () => void;
  /** Icon of the close button. */
  closeIcon?: IconName;
  closeLabel?: string;
  action?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}

/** Full-height modal page; nested sheets stack in the browser's top layer. */
export function Sheet({ title, onClose, closeIcon = "back", closeLabel, action, children, footer }: SheetProps) {
  const m = useMessages();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <header className="sheet__bar">
        <button type="button" className="iconButton" aria-label={closeLabel ?? m.common.back} onClick={onClose}>
          <Icon name={closeIcon} />
        </button>
        <h2 className="sheet__title">{title}</h2>
        <div className="sheet__action">{action}</div>
      </header>
      <div className="sheet__body">{children}</div>
      {footer && <footer className="sheet__footer">{footer}</footer>}
    </dialog>
  );
}
