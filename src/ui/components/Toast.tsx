import { useEffect } from "react";
import { useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { editorSlice, uiSlice } from "../../store/slices";

const TOAST_MS = 5000;

/** Rendered inside the open sheet, because a modal dialog makes everything outside it unclickable. */
export function Toast() {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const toast = useAppSelector((state) => state.ui.toast);
  useEffect(() => {
    if (!toast) {
      return undefined;
    }
    const timer = setTimeout(() => dispatch(uiSlice.actions.uiChanged({ toast: null })), TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast, dispatch]);
  if (!toast) {
    return null;
  }
  return (
    <div className="toast" role="status">
      <span>
        {toast.kind === "record"
          ? m.editor.newRecord(toast.records.map((key) => m.records[key]).join(", "))
          : toast.kind === "message"
            ? toast.text
            : toast.kind === "setRemoved"
              ? m.editor.setRemoved
              : m.editor[toast.change]}
      </span>
      {(toast.kind === "setRemoved" || toast.kind === "entryChanged") && (
        <button
          type="button"
          className="toast__action"
          onClick={() => {
            dispatch(
              toast.kind === "setRemoved"
                ? editorSlice.actions.setRestored(toast)
                : editorSlice.actions.entryRestored(toast),
            );
            dispatch(uiSlice.actions.uiChanged({ toast: null }));
          }}
        >
          {m.common.undo}
        </button>
      )}
    </div>
  );
}
