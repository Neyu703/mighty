import { useState } from "react";
import { DEFAULT_SETTINGS } from "../../../core/settings";
import { entriesOf, fieldsOf } from "../../../core/settingsPages";
import { scheduleAlarm } from "../../../features/alarm/alarm";
import { GymPrompt } from "../../../features/gyms/GymPrompt";
import { RackRows } from "../../../features/racks/RackRows";
import { useMessages } from "../../../i18n";
import { unlockSound } from "../../../platform/sound";
import type { Group as PageGroupData, Page, Widget } from "../../../settings/pages";
import { Group } from "../../../shared/ui/Group";
import { useAppDispatch, useAppSelector } from "../../../store";
import { settingsSlice } from "../../../store/slices";
import { Icon } from "../../components/Icon";
import { SettingRow, useText } from "../../components/SettingRow";
import { Sheet } from "../../components/Sheet";
import { ThemeEditor } from "../ThemeEditor";
import { BackupPanel } from "./BackupPanel";
import { HealthGuide } from "./HealthGuide";
import { useShown } from "./useShown";

/** A row that leads on, with what is chosen there right now. */
function LinkRow({ label, value, onClick }: { label: string; value: string; onClick: () => void }) {
  return (
    <button type="button" className="row" onClick={onClick}>
      <span className="row__text">{label}</span>
      <span className="hint">{value}</span>
      <Icon name="chevron" />
    </button>
  );
}

function ThemeRow() {
  const m = useMessages();
  const shown = useShown();
  const [open, setOpen] = useState(false);
  return (
    <>
      <LinkRow label={m.theme.title} value={shown("theme")} onClick={() => setOpen(true)} />
      {open && <ThemeEditor onClose={() => setOpen(false)} />}
    </>
  );
}

function GymRow() {
  const m = useMessages();
  const shown = useShown();
  const [open, setOpen] = useState(false);
  return (
    <>
      <LinkRow label={m.gyms.title} value={shown("gym")} onClick={() => setOpen(true)} />
      {open && <GymPrompt onClose={() => setOpen(false)} />}
    </>
  );
}

function TestAlarmRow() {
  const m = useMessages();
  const settings = useAppSelector((state) => state.settings);
  const preview = () => {
    unlockSound();
    scheduleAlarm(settings, Date.now() + (settings.countdownBeeps ? 3100 : 0), () => undefined);
  };
  return (
    <button type="button" className="row row--action" onClick={preview}>
      {m.prefs.testAlarm}
    </button>
  );
}

/** Widgets that are rows of the group's card; the others bring their own cards. */
const ROW_WIDGETS: Partial<Record<Widget, () => React.ReactNode>> = {
  theme: ThemeRow,
  gym: GymRow,
  racks: RackRows,
  testAlarm: TestAlarmRow,
};
const PANELS: Partial<Record<Widget, () => React.ReactNode>> = { backup: BackupPanel, healthGuide: HealthGuide };

function PageGroup({ group }: { group: PageGroupData }) {
  const text = useText();
  const entries = entriesOf(group.fields ?? []);
  const Extra = group.widget && ROW_WIDGETS[group.widget];
  const Panel = group.widget && PANELS[group.widget];
  if (Panel) {
    return <Panel />;
  }
  return (
    <Group title={group.title && text(group.title)} hint={group.hint && text(group.hint)} folded={group.folded}>
      <div className="list">
        {entries.map(({ name, row }) => (
          <SettingRow key={`${name}-${row.id}`} name={name} row={row} />
        ))}
        {Extra && <Extra />}
      </div>
    </Group>
  );
}

export function SettingsPage({ page, onClose }: { page: Page; onClose: () => void }) {
  const m = useMessages();
  const text = useText();
  const dispatch = useAppDispatch();
  const current = useAppSelector((state) => state.settings) as unknown as Record<string, unknown>;
  const defaults = DEFAULT_SETTINGS as unknown as Record<string, unknown>;
  const names = fieldsOf(page);
  const changed = names.some((name) => JSON.stringify(current[name]) !== JSON.stringify(defaults[name]));
  const reset = () =>
    dispatch(settingsSlice.actions.settingsChanged(Object.fromEntries(names.map((name) => [name, defaults[name]]))));
  return (
    <Sheet title={text(page.title)} onClose={onClose} push>
      {page.groups.map((group, index) => (
        <PageGroup key={index} group={group} />
      ))}
      {changed && (
        <button type="button" className="button button--quiet button--small settings__reset" onClick={reset}>
          {m.prefs.reset}
        </button>
      )}
    </Sheet>
  );
}
