import { useEffect } from "react";
import { useMessages } from "../../i18n";
import { useAppDispatch, useAppSelector } from "../../store";
import { leavesAsToast } from "../../shared/ui/leave";
import { stay } from "../../store/leaving";
import { editorSlice, programmesSlice, templatesSlice, uiSlice } from "../../store/slices";
import { undoMerge } from "../actions";
import { Icon } from "./Icon";

const TOAST_MS = 5000;
/** Undoing a merge deserves a second look. */
const MERGED_MS = 12_000;

/** Rendered inside the open sheet, because a modal dialog makes everything outside it unclickable. */
export function Toast({ closable = false }: { closable?: boolean }) {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const toast = useAppSelector((state) => state.ui.toast);
  const announcement = useAppSelector((state) => state.ui.announcement);
  useEffect(() => {
    if (!announcement) {
      return undefined;
    }
    const timer = setTimeout(() => dispatch(uiSlice.actions.uiChanged({ announcement: null })), TOAST_MS);
    return () => clearTimeout(timer);
  }, [announcement, dispatch]);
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
  const text = !toast
    ? ""
    : toast.kind === "templateRemoved"
      ? m.start.templateRemoved
      : toast.kind === "programmeRemoved"
        ? m.programmes.removed
        : toast.kind === "merged"
          ? m.merge.done(toast.name)
          : toast.kind === "record"
            ? m.editor.newRecord(toast.records.map((key) => m.records[key]).join(", "))
            : toast.kind === "message"
              ? toast.text
              : toast.kind === "setRemoved"
                ? m.editor.setRemoved
                : m.editor[toast.change];
  return (
    <>
      {/* Always in the page: a region that arrives together with its text is often not read out */}
      <p className="visuallyHidden" role="status">
        {text}
      </p>
      <p className="visuallyHidden" role="status">
        {announcement}
      </p>
      {toast && (
        <div ref={leavesAsToast} className="toast">
          <span>{text}</span>
          {toast.kind === "merged" && (
            <button
              type="button"
              className="toast__action"
              onClick={() => dispatch(undoMerge(toast.exercise, toast.before))}
            >
              {m.common.undo}
            </button>
          )}
          {(toast.kind === "setRemoved" ||
            toast.kind === "entryChanged" ||
            toast.kind === "templateRemoved" ||
            toast.kind === "programmeRemoved") && (
            <button
              type="button"
              className="toast__action"
              onClick={() => {
                if (toast.kind === "setRemoved" || toast.kind === "entryChanged") {
                  dispatch(stay(toast.kind === "setRemoved" ? toast.set.id : toast.entry.id));
                }
                dispatch(
                  toast.kind === "templateRemoved"
                    ? templatesSlice.actions.saved([toast.template])
                    : toast.kind === "programmeRemoved"
                      ? programmesSlice.actions.saved([toast.programme])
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
          {closable && (
            <button
              type="button"
              className="toast__close"
              aria-label={m.common.close}
              onClick={() => dispatch(uiSlice.actions.uiChanged({ toast: null }))}
            >
              <Icon name="close" />
            </button>
          )}
        </div>
      )}
    </>
  );
}
