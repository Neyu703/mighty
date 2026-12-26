import type { ComponentProps } from "react";
import { useMessages } from "../../i18n";
import {
  NumberDialog as SharedNumberDialog,
  NumberField as SharedNumberField,
  type NumberLabels,
} from "../../shared/ui/NumberDialog";

function useNumberLabels(): NumberLabels {
  const m = useMessages();
  const { less, more, erase, decimalSign, range } = m.keypad;
  return { less, more, erase, done: m.common.done, decimalSign, range };
}

export function NumberDialog(props: Omit<ComponentProps<typeof SharedNumberDialog>, "labels">) {
  return <SharedNumberDialog {...props} labels={useNumberLabels()} />;
}

type FieldProps = ComponentProps<typeof SharedNumberField>;
/** Takes `labels` away from each kind of field on its own, which `Omit` on the union would merge. */
type Unlabelled<Props> = Props extends unknown ? Omit<Props, "labels"> : never;

export function NumberField(props: Unlabelled<FieldProps>) {
  return <SharedNumberField {...(props as FieldProps)} labels={useNumberLabels()} />;
}
