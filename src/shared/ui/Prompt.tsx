import { useEffect, useRef, type ReactNode } from "react";

interface PromptProps {
  title: string;
  body?: ReactNode;
  onClose: () => void;
  children: ReactNode;
}

/** Small modal card for confirmations and option menus, anchored within thumb reach. */
export function Prompt({ title, body, onClose, children }: PromptProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="prompt"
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
