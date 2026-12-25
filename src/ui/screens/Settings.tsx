import { useState } from "react";
import { searchSettings } from "../../core/settingsPages";
import { useFormat, useLanguage, useMessages } from "../../i18n";
import { PAGE_GROUPS, PAGES, type Page } from "../../settings/pages";
import { Icon, type IconName } from "../components/Icon";
import { SettingRow, useText } from "../components/SettingRow";
import { SettingsPage } from "./settings/SettingsPage";
import { useShown } from "./settings/useShown";

const ICONS: Record<Page["id"], { icon: IconName; tone: "tint" | "green" | "orange" | "red" | "grey" }> = {
  training: { icon: "workout", tone: "tint" },
  rest: { icon: "timer", tone: "orange" },
  gym: { icon: "plate", tone: "grey" },
  suggestions: { icon: "bulb", tone: "green" },
  look: { icon: "drop", tone: "tint" },
  general: { icon: "globe", tone: "grey" },
  goals: { icon: "chart", tone: "green" },
  profile: { icon: "person", tone: "orange" },
  health: { icon: "heart", tone: "red" },
  data: { icon: "archive", tone: "grey" },
};

function PageRow({ page, onOpen }: { page: Page; onOpen: () => void }) {
  const text = useText();
  const shown = useShown();
  const { icon, tone } = ICONS[page.id];
  return (
    <button type="button" className="row" onClick={onOpen}>
      <span className={`settings__tile settings__tile--${tone}`}>
        <Icon name={icon} />
      </span>
      <span className="row__text">{text(page.title)}</span>
      {page.value && <span className="hint settings__value">{shown(page.value)}</span>}
      <Icon name="chevron" />
    </button>
  );
}

export function Settings() {
  const m = useMessages();
  const format = useFormat();
  const language = useLanguage();
  const [query, setQuery] = useState("");
  const [opened, setOpened] = useState<Page["id"] | null>(null);
  const page = PAGES.find((item) => item.id === opened);
  const found = query.trim() ? searchSettings(query, language) : null;
  return (
    <>
      <h1 className="pageTitle">{m.settings.title}</h1>
      <input
        type="search"
        className="textInput"
        aria-label={m.prefs.search}
        placeholder={m.prefs.search}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {found ? (
        <>
          {found.map(({ page: match, entries }) => (
            <div key={match.id} className="list">
              <PageRow page={match} onOpen={() => setOpened(match.id)} />
              {entries.map(({ name, row }) => (
                <SettingRow key={`${name}-${row.id}`} name={name} row={row} />
              ))}
            </div>
          ))}
          {found.length === 0 && <p className="empty">{m.prefs.nothing}</p>}
        </>
      ) : (
        <>
          {PAGE_GROUPS.map((pages) => (
            <div key={pages[0]!.id} className="list settings__menu">
              {pages.map((item) => (
                <PageRow key={item.id} page={item} onOpen={() => setOpened(item.id)} />
              ))}
            </div>
          ))}
          <p className="hint settings__about">
            {m.settings.version} {__APP_VERSION__} · {format.day(__BUILD_TIME__)}
            <br />
            {m.settings.credit}
          </p>
        </>
      )}
      {page && <SettingsPage page={page} onClose={() => setOpened(null)} />}
    </>
  );
}
