/**
 * Opens a dialog with the focus on itself instead of on its first button: its name is read out and the next
 * Tab reaches the first control. A field that would get the focus keeps it.
 */
export function showModal(dialog: HTMLDialogElement | null): void {
  if (!dialog) {
    return;
  }
  dialog.showModal();
  if (!document.activeElement?.matches("input, textarea")) {
    dialog.focus({ preventScroll: true });
  }
}
