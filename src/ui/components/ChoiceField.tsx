import type { ComponentProps } from "react";
import { useMessages } from "../../i18n";
import { ChoiceField as SharedChoiceField } from "../../shared/ui/ChoiceField";

export type { Choice } from "../../shared/ui/ChoiceField";

type ChoiceFieldProps<Value extends string | number> = Omit<
  ComponentProps<typeof SharedChoiceField<Value>>,
  "searchLabel"
>;

export function ChoiceField<Value extends string | number>(props: ChoiceFieldProps<Value>) {
  const m = useMessages();
  return <SharedChoiceField {...props} searchLabel={m.common.search} />;
}
