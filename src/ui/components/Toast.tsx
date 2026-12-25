import { useEffect } from "react";
import { useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { leavesAsToast } from "../../shared/ui/leave";
import { editorSlice, templatesSlice, uiSlice } from "../../store/slices";
import { undoMerge } from "../actions";

const TOAST_MS = 5000;
/** Undoing a merge deserves a second look. */
const MERGED_MS = 12_000;

/** Rendered inside the open sheet, because a modal dialog makes everything outside it unclickable. */
export function Toast() {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const toast = useAppSelector((state) => state.ui.toast);
  useEffect(() => {
    if (!toast) {
      return undefined;
    }
    const timer = setTimeout(
      () => dispatch(uiSlice.actions.uiChanged({ toast: null })),
      toast.kind === "merged" ? MERGED_MS : TOAST_MS,
    );
    return () => clearTimeout(timer);
  }, [toast, dispatch]);
  if (!toast) {
    return null;
  }
  return (
    <div ref={leavesAsToast} className="toast" role="status">
      <span>
        {toast.kind === "templateRemoved"
          ? m.start.templateRemoved
          : toast.kind === "merged"
            ? m.merge.done(toast.name)
            : toast.kind === "record"
              ? m.editor.newRecord(toast.records.map((key) => m.records[key]).join(", "))
              : toast.kind === "message"
                ? toast.text
                : toast.kind === "setRemoved"
                  ? m.editor.setRemoved
                  : m.editor[toast.change]}
      </span>
      {toast.kind === "merged" && (
        <button
          type="button"
          className="toast__action"
          onClick={() => dispatch(undoMerge(toast.exercise, toast.before))}
        >
          {m.common.undo}
        </button>
      )}
      {(toast.kind === "setRemoved" || toast.kind === "entryChanged" || toast.kind === "templateRemoved") && (
        <button
          type="button"
          className="toast__action"
          onClick={() => {
            dispatch(
              toast.kind === "templateRemoved"
                ? templatesSlice.actions.saved([toast.template])
                : toast.kind === "setRemoved"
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
