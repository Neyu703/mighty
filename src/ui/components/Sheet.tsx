import type { ComponentProps } from "react";
import { useMessages } from "../../i18n";
import { Sheet as SharedSheet } from "../../shared/ui/Sheet";

type SheetProps = Omit<ComponentProps<typeof SharedSheet>, "closeLabel"> & { closeLabel?: string };

export function Sheet({ closeLabel, ...props }: SheetProps) {
  const m = useMessages();
  return <SharedSheet {...props} closeLabel={closeLabel ?? m.common.back} />;
}
