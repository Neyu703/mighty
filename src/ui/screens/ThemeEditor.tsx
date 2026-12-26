import { useRef, useState } from "react";
import { newId } from "../../core/ids";
import { DEFAULT_SETTINGS } from "../../core/settings";
import {
  makeReadable,
  PRESETS,
  resolveTheme,
  SYSTEM_THEME,
  unreadable,
  type ColourKey,
  type Theme,
} from "../../core/theme";
import { readThemeFile, writeThemeFile } from "../../core/themeFile";
import { useMessages } from "../../i18n";
import { saveFile } from "../../platform/files";
import { useAppDispatch, useAppSelector } from "../../store";
import { settingsSlice, uiSlice } from "../../store/slices";
import { Icon } from "../components/Icon";
import { Prompt } from "../components/Prompt";
import { Sheet } from "../components/Sheet";

/** A real set block, so every colour is seen where it is used. */
function Preview() {
  const m = useMessages();
  return (
    <div className="themePreview" aria-label={m.theme.preview}>
      <p className="exercise__name">Bench Press (Barbell)</p>
      <div className="sets sets--2">
        {[true, false].map((done, index) => (
          <div key={index} className={`set${done ? " set--done" : ""}`}>
            <div className="sets__row">
              <span className={`sets__mark${index ? "" : " sets__mark--warmup"}`}>{index ? 1 : "W"}</span>
              <span className="sets__previous">60 kg × 8</span>
              <span className="cell">60</span>
              <span className="cell">8</span>
              <span className="sets__tick" data-pressed={done}>
                <Icon name="check" />
              </span>
            </div>
            <p className={`restLine${done ? " restLine--done" : ""}`}>2:00</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ThemeEditor({ onClose }: { onClose: () => void }) {
  const m = useMessages();
  const dispatch = useAppDispatch();
  const themeId = useAppSelector((state) => state.settings.themeId);
  const settings = useAppSelector((state) => state.settings);
  const custom = settings.customThemes;
  const input = useRef<HTMLInputElement>(null);
  const [removing, setRemoving] = useState(false);
  const active = resolveTheme(themeId, custom, window.matchMedia("(prefers-color-scheme: dark)").matches);
  const own = custom.find((theme) => theme.id === themeId);
  const problems = unreadable(active.colours);

  const select = (id: string, customThemes = custom) =>
    dispatch(settingsSlice.actions.settingsChanged({ themeId: id, customThemes }));
  /** Changing a preset makes an own copy of it first. */
  const save = (changes: Partial<Theme>) => {
    const next: Theme = own
      ? { ...own, ...changes }
      : { ...active, id: newId(), name: m.theme.copy(active.name), ...changes };
    select(next.id, own ? custom.map((theme) => (theme.id === own.id ? next : theme)) : [...custom, next]);
  };

  return (
    <Sheet title={m.theme.title} onClose={onClose}>
      <Preview />
      <ul className="list">
        {[...PRESETS, ...custom].map((theme) => (
          <li key={theme.id}>
            <button type="button" className="row" aria-pressed={theme.id === themeId} onClick={() => select(theme.id)}>
              <span className="themeDots" aria-hidden="true">
                {[theme.colours.background, theme.colours.accent, theme.colours.done].map((colour, index) => (
                  <span key={index} style={{ background: colour }} />
                ))}
              </span>
              <span className="row__text">{theme.name}</span>
              {theme.id === themeId && <Icon name="check" />}
            </button>
          </li>
        ))}
        <li>
          <button
            type="button"
            className="row"
            aria-pressed={themeId === SYSTEM_THEME}
            onClick={() => select(SYSTEM_THEME)}
          >
            <span className="row__text">{m.theme.system}</span>
            {themeId === SYSTEM_THEME && <Icon name="check" />}
          </button>
        </li>
      </ul>
      <h3 className="listTitle">{m.theme.own}</h3>
      {own && (
        <label className="field">
          <span>{m.theme.name}</span>
          <input className="textInput" value={own.name} onChange={(event) => save({ name: event.target.value })} />
        </label>
      )}
      <div className="list">
        {(Object.keys(active.colours) as ColourKey[]).map((key) => (
          <label key={key} className="row row--static">
            <span className="row__text">{m.theme.colours[key]}</span>
            <input
              type="color"
              className="swatch"
              value={active.colours[key]}
              onChange={(event) => save({ colours: { ...active.colours, [key]: event.target.value } })}
            />
          </label>
        ))}
      </div>
      {problems.length > 0 && (
        <>
          <p className="exercise__warning" role="status">
            {m.theme.hard(problems.map((key) => m.theme.colours[key]).join(", "))}
          </p>
          <button type="button" className="button" onClick={() => save({ colours: makeReadable(active.colours) })}>
            {m.theme.fix}
          </button>
        </>
      )}
      <button
        type="button"
        className="button"
        onClick={() =>
          void saveFile(`${active.name}.mighty-theme.json`, writeThemeFile(active, settings), "application/json")
        }
      >
        {m.theme.share}
      </button>
      <button type="button" className="button" onClick={() => input.current?.click()}>
        {m.theme.import}
      </button>
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={async (event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) {
            return;
          }
          const shared = readThemeFile(await file.text().catch(() => ""), newId());
          if (shared) {
            select(shared.theme.id, [...custom, shared.theme]);
            dispatch(settingsSlice.actions.settingsChanged(shared.look));
          } else {
            dispatch(uiSlice.actions.uiChanged({ toast: { kind: "message", text: m.theme.bad } }));
          }
        }}
      />
      {own && (
        <button type="button" className="button button--danger" onClick={() => setRemoving(true)}>
          {m.theme.remove}
        </button>
      )}
      {own && removing && (
        <Prompt title={`${m.theme.remove}: ${own.name}`} onClose={() => setRemoving(false)}>
          <button
            type="button"
            className="button button--danger"
            onClick={() => {
              select(
                DEFAULT_SETTINGS.themeId,
                custom.filter((theme) => theme.id !== own.id),
              );
              setRemoving(false);
            }}
          >
            {m.common.delete}
          </button>
          <button type="button" className="button" onClick={() => setRemoving(false)}>
            {m.common.cancel}
          </button>
        </Prompt>
      )}
    </Sheet>
  );
}
