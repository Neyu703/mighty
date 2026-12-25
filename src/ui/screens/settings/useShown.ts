import { shownValue } from "../../../core/settingsPages";
import { resolveTheme, SYSTEM_THEME } from "../../../core/theme";
import { formatClock } from "../../../core/units";
import { useFormat, useMessages } from "../../../i18n";
import { useText } from "../../components/SettingRow";
import type { Page } from "../../../settings/pages";
import { useAppSelector } from "../../../store";

/** What an overview row shows next to its title. */
export function useShown(): (value: NonNullable<Page["value"]>) => string {
  const m = useMessages();
  const format = useFormat();
  const text = useText();
  const settings = useAppSelector((state) => state.settings);
  return (value) => {
    if (value === "theme") {
      return settings.themeId === SYSTEM_THEME
        ? m.theme.system
        : resolveTheme(settings.themeId, settings.customThemes, true).name;
    }
    if (value === "gym") {
      return settings.gyms.find((gym) => gym.id === settings.gymId)?.name ?? "";
    }
    if (value === "backup") {
      return settings.lastBackupAt ? format.day(settings.lastBackupAt) : "";
    }
    const shown = shownValue(value, settings as unknown as Record<string, unknown>);
    if (typeof shown === "boolean") {
      return shown ? m.prefs.on : m.prefs.off;
    }
    if (typeof shown === "object") {
      return shown ? text(shown) : "";
    }
    return value === "restSeconds" ? formatClock(shown as number) : String(shown);
  };
}
