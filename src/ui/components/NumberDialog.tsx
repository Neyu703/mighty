import type { ComponentProps } from "react";
import { useMessages } from "../../i18n";
import {
  NumberDialog as SharedNumberDialog,
  NumberField as SharedNumberField,
  type NumberLabels,
} from "../../shared/ui/NumberDialog";

function useNumberLabels(): NumberLabels {
  const m = useMessages();
  const { less, more, erase, decimalSign, decimalName } = m.keypad;
  return { less, more, erase, done: m.common.done, decimal: { sign: decimalSign, name: decimalName } };
}

export function NumberDialog(props: Omit<ComponentProps<typeof SharedNumberDialog>, "labels">) {
  return <SharedNumberDialog {...props} labels={useNumberLabels()} />;
}

export function NumberField(props: Omit<ComponentProps<typeof SharedNumberField>, "labels">) {
  return <SharedNumberField {...props} labels={useNumberLabels()} />;
}
