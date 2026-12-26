import { useEffect, useState } from "react";

/**
 * Gives the focus back to whatever had it when a dialog opened. Closing a dialog that React has already
 * taken out of the page does not do that by itself. Call it after the effect that opens the dialog.
 */
export function useReturnFocus(fallback?: HTMLElement | null): void {
  const [opener] = useState(() => {
    // Safari does not focus a button that is tapped: the focus stays on the page or on the open dialog
    const active = document.activeElement as HTMLElement | null;
    return active === document.body || active instanceof HTMLDialogElement ? (fallback ?? active) : active;
  });
  useEffect(
    () => () => {
      if (opener?.isConnected && document.activeElement === document.body) {
        opener.focus({ preventScroll: true });
      }
    },
    [opener],
  );
}
