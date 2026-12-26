import type { ComponentProps } from "react";
import { useMessages } from "../../i18n";
import { DurationDialog as SharedDurationDialog } from "../../shared/ui/DurationDialog";
import { NumberField as SharedNumberField, type NumberLabels } from "../../shared/ui/NumberField";

function useNumberLabels(): NumberLabels {
  const m = useMessages();
  const { decimalSign, range, hours, minutes, seconds, feet, inches } = m.keypad;
  return { done: m.common.done, decimalSign, range, hours, minutes, seconds, feet, inches };
}

export function DurationDialog(props: Omit<ComponentProps<typeof SharedDurationDialog>, "labels">) {
  return <SharedDurationDialog {...props} labels={useNumberLabels()} />;
}

type FieldProps = ComponentProps<typeof SharedNumberField>;
/** Takes `labels` away from each kind of field on its own, which `Omit` on the union would merge. */
type Unlabelled<Props> = Props extends unknown ? Omit<Props, "labels"> : never;

export function NumberField(props: Unlabelled<FieldProps>) {
  return <SharedNumberField {...(props as FieldProps)} labels={useNumberLabels()} />;
}
