import { SCHEMES, type Scheme } from "../../data/progression";
import { useMessages } from "../../i18n";
import { resolveLanguage } from "../../core/language";
import { SCHEME_LABELS, withScheme } from "../../settings/suggestions";
import { useAppDispatch, useAppSelector } from "../../store";
import { settingsSlice } from "../../store/slices";
import { ChoiceField } from "../../ui/components/ChoiceField";

/** The progression scheme of one exercise. */
export function SchemeField({ exerciseId }: { exerciseId: string }) {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const { scheme, schemes, language } = useAppSelector((state) => state.settings);
  const names = resolveLanguage(language, navigator.language);
  return (
    <ChoiceField
      stacked
      label={m.editor.progression}
      value={schemes[exerciseId] ?? "default"}
      options={[
        { value: "default", label: m.editor.progressionDefault(SCHEME_LABELS[scheme][names]) },
        ...SCHEMES.map((value) => ({ value, label: SCHEME_LABELS[value][names] })),
      ]}
      onChange={(value: Scheme | "default") =>
        dispatch(
          settingsSlice.actions.settingsChanged({
            schemes: withScheme(schemes, exerciseId, value === "default" ? null : value),
          }),
        )
      }
    />
  );
}
